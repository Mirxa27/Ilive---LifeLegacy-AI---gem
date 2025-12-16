import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

// Robust Environment Key Retrieval
const getAPIKey = (): string => {
    try {
        // @ts-ignore
        if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
            // @ts-ignore
            return process.env.API_KEY;
        }
    } catch (e) {
        // Ignore reference errors
    }
    return '';
};

// Initialize the API client strictly
// @ts-ignore
const getAI = () => new GoogleGenAI({ apiKey: getAPIKey() });

// --- UTILS ---
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = reader.result as string;
      if (res) {
          resolve(res.split(',')[1]); 
      } else {
          reject(new Error("Failed to convert blob to base64"));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Retry logic wrapper with exponential backoff
const withRetry = async <T>(
    operation: () => Promise<T>, 
    retries: number = 2, 
    delay: number = 1000
): Promise<T> => {
    try {
        return await operation();
    } catch (error: any) {
        if (retries <= 0) throw error;
        
        const msg = error.message?.toLowerCase() || '';
        const isRetryable = msg.includes('fetch failed') || msg.includes('503') || msg.includes('429') || msg.includes('overloaded');
        
        if (!isRetryable) throw error;

        console.warn(`Operation failed, retrying in ${delay}ms... (${retries} attempts left)`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return withRetry(operation, retries - 1, delay * 2);
    }
};

// --- AUDIO CONTEXT MANAGEMENT ---
let sharedAudioContext: AudioContext | null = null;

const getGlobalAudioContext = () => {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
        sharedAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (sharedAudioContext.state === 'suspended') {
        sharedAudioContext.resume();
    }
    return sharedAudioContext;
};

// --- ROBUST AUDIO PLAYER ---
export const playPCMData = async (base64Data: string, sampleRate = 24000) => {
    try {
        const audioContext = getGlobalAudioContext();
        
        const binaryString = atob(base64Data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }

        let audioBuffer: AudioBuffer;

        try {
            // Attempt 1: Standard Browser Decoding
            const bufferCopy = bytes.buffer.slice(0);
            audioBuffer = await audioContext.decodeAudioData(bufferCopy);
        } catch (decodeError) {
            // Attempt 2: Fallback to Raw PCM
            const dataInt16 = new Int16Array(bytes.buffer);
            audioBuffer = audioContext.createBuffer(1, dataInt16.length, sampleRate);
            const channelData = audioBuffer.getChannelData(0);
            
            for (let i = 0; i < dataInt16.length; i++) {
                channelData[i] = dataInt16[i] / 32768.0;
            }
        }

        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
        return source;
    } catch (e) {
        console.error("Audio playback fatal error:", e);
        throw e;
    }
};

// --- CHAT (Gemini 3 Pro) ---

interface ChatConfig {
  systemInstruction: string;
  thinkingConfig?: { thinkingBudget: number };
}

interface ChatHistoryEntry {
  role: string;
  parts: { text: string }[];
}

export const sendMessageToAvatar = async (
  history: ChatHistoryEntry[],
  newMessage: string,
  useThinking: boolean = false,
  systemInstruction?: string
): Promise<string | undefined> => {
  return withRetry(async () => {
      const ai = getAI();
      const model = "gemini-3-pro-preview";
      
      const config: ChatConfig = {
          systemInstruction: systemInstruction || "You are the digital avatar of the user, created to preserve their legacy.",
      };

      if (useThinking) {
          config.thinkingConfig = { thinkingBudget: 1024 };
      }

      const chat = ai.chats.create({
          model,
          history: history,
          config
      });

      const result = await chat.sendMessage({ message: newMessage });
      return result.text;
  });
};

// --- DAILY QUOTE ---
export const generateDailyQuote = async (archetype: string, name: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash"; 

        const prompt = `Generate a short, profound quote for ${name} (${archetype}). Return ONLY text.`;

        const response = await ai.models.generateContent({
            model,
            contents: prompt
        });

        return response.text?.trim() || "Your legacy is built one day at a time.";
    });
};

// --- PERSONALITY ANALYSIS ---
export const analyzePersonality = async (answers: string[]) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-3-pro-preview";

        const prompt = `
        Analyze these user answers to identify their Legacy Archetype.
        Answers: ${answers.join(' | ')}
        
        Return JSON: { "archetype": string, "traits": string[], "description": string, "suggestedFeature": string }
        suggestedFeature must be one of: LIVE_AVATAR, IMAGE_STUDIO, MEMORY_CAPSULES.
        `;

        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                thinkingConfig: { thinkingBudget: 1024 } 
            }
        });

        const text = response.text;
        if (!text) throw new Error("No analysis generated");
        
        try {
            const jsonStr = text.replace(/```json|```/g, '').trim();
            return JSON.parse(jsonStr);
        } catch (e) {
            console.error("JSON Parse Error", e);
            return {
                archetype: "The Pioneer",
                traits: ["Resilient", "Authentic"],
                description: "A builder of new paths.",
                suggestedFeature: "LIVE_AVATAR"
            };
        }
    });
};

// --- VISION ---
export const analyzeImage = async (base64Image: string, prompt: string = "Analyze this image.") => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-3-pro-preview";

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: prompt }
                ]
            }
        });
        return response.text || "No analysis generated.";
    });
};

export const analyzeVideo = async (base64Video: string, mimeType: string, prompt: string = "Describe this video.") => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-3-pro-preview";

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Video } },
                    { text: prompt }
                ]
            }
        });
        return response.text || "No analysis generated.";
    });
};

// --- AUDIO/SPEECH ---
export const transcribeAudio = async (base64Audio: string, mimeType: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash";

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Audio } },
                    { text: "Transcribe exactly." }
                ]
            }
        });
        return response.text || "No transcription generated.";
    });
};

export const generateSpeech = async (text: string, voiceName: string = 'Kore') => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash-preview-tts";

        const response = await ai.models.generateContent({
            model,
            contents: { parts: [{ text }] },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName }
                    }
                }
            }
        });

        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!audioData) throw new Error("No audio data generated.");
        return audioData;
    });
};

// --- GROUNDING ---

interface GroundingUrl {
  uri: string;
  title: string;
}

interface GroundingChunk {
  web?: { uri: string; title?: string };
  maps?: { uri: string; title?: string };
}

interface SearchResult {
  text: string;
  urls: GroundingUrl[];
}

export const searchWorldInfo = async (query: string): Promise<SearchResult> => {
  return withRetry(async () => {
      const ai = getAI();
      const model = "gemini-2.5-flash";

      const response = await ai.models.generateContent({
          model,
          contents: query,
          config: { tools: [{ googleSearch: {} }] },
      });

      const text = response.text;
      const groundingChunks: GroundingChunk[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const urls = groundingChunks
          .map((chunk) => chunk.web)
          .filter((web): web is NonNullable<typeof web> => web !== undefined)
          .map((web) => ({ uri: web.uri, title: web.title || 'Web Source' }));

      return { text: text || "No information found.", urls };
  });
};

interface MapsConfig {
  tools: Array<{ googleMaps: Record<string, never> }>;
  toolConfig?: {
    retrievalConfig: {
      latLng: { latitude: number; longitude: number };
    };
  };
}

export const findPlaces = async (query: string, userLocation?: { lat: number; lng: number }): Promise<SearchResult> => {
  return withRetry(async () => {
      const ai = getAI();
      const model = "gemini-2.5-flash";

      const config: MapsConfig = { tools: [{ googleMaps: {} }] };
      if (userLocation) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: { latitude: userLocation.lat, longitude: userLocation.lng }
          }
        };
      }

      const response = await ai.models.generateContent({ model, contents: query, config });

      const text = response.text;
      const groundingChunks: GroundingChunk[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const urls: GroundingUrl[] = [];

      groundingChunks.forEach((chunk) => {
          if (chunk.web?.uri) urls.push({ uri: chunk.web.uri, title: chunk.web.title || "Web Source" });
          if (chunk.maps?.uri) urls.push({ uri: chunk.maps.uri, title: chunk.maps.title || "Map Location" });
      });

      return { text: text || "No places found.", urls };
  });
};

// --- IMAGE GENERATION ---
export const generateLegacyImage = async (
    prompt: string, 
    size: '1K' | '2K' | '4K' = '1K',
    aspectRatio: "1:1" | "3:4" | "4:3" | "16:9" | "9:16" = "1:1"
) => {
    // Force Key Selection for High Quality Models
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) await window.aistudio.openSelectKey();
    }

    // IMPORTANT: Create new instance to pick up the key if user just selected it
    const ai = new GoogleGenAI({ apiKey: getAPIKey() });
    const model = "gemini-3-pro-image-preview";

    try {
        const response = await ai.models.generateContent({
            model,
            contents: { parts: [{ text: prompt }] },
            config: {
                imageConfig: { imageSize: size, aspectRatio: aspectRatio }
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        throw new Error("No image data received.");
    } catch (e: unknown) {
        const errorMessage = e instanceof Error ? e.message : 'Unknown error';
        throw new Error(`Image Generation Error: ${errorMessage}`);
    }
};

export const generate3DAvatarFromImage = async (base64Image: string): Promise<string> => {
    const analysis = await analyzeImage(base64Image, "Describe age, gender, ethnicity, skin tone, eye color, hair style/color, glasses, and facial features concisely.");
    const prompt = `Generate a high-end 3D character render in Pixar style. Features: ${analysis}. Studio lighting, soft background.`;
    return generateLegacyImage(prompt, '1K', '1:1');
}

export const editLegacyImage = async (base64Image: string, prompt: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash-image"; 

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: prompt }
                ]
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
        throw new Error("Model did not return an edited image.");
    });
};

// --- VEO VIDEO GENERATION (STRICT POLLING) ---

interface VeoConfig {
    numberOfVideos: number;
    resolution: '720p' | '1080p';
    aspectRatio: '16:9' | '9:16';
}

export const generateVeoVideo = async (
    prompt: string, 
    aspectRatio: '16:9' | '9:16', 
    imageBytes?: string
): Promise<string> => {
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) await window.aistudio.openSelectKey();
    }

    // New instance for fresh key
    const ai = new GoogleGenAI({ apiKey: getAPIKey() });
    const model = 'veo-3.1-fast-generate-preview';

    const config: VeoConfig = {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
    };

    let operation;
    
    try {
        if (imageBytes) {
            operation = await ai.models.generateVideos({
                model,
                prompt, // Prompt is optional when image provided but good to include
                image: { imageBytes, mimeType: 'image/png' },
                config
            });
        } else {
            operation = await ai.models.generateVideos({
                model,
                prompt,
                config
            });
        }
    } catch(e: unknown) {
        const errorMessage = e instanceof Error ? e.message : 'Unknown error';
        throw new Error(`Failed to start Veo: ${errorMessage}`);
    }

    // STRICT Polling Pattern
    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000)); // 10s delay
        operation = await ai.operations.getVideosOperation({ operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation completed but returned no URI.");
    
    return `${videoUri}&key=${getAPIKey()}`;
};


// --- LIVE API (AUDIO) ---
export interface LiveConfig {
    systemInstruction?: string;
    voiceName?: string;
    suppressPlayback?: boolean;
    onTextOutputChunk?: (text: string) => void;
}

export class LiveClient {
    private sessionPromise: Promise<any> | null = null;
    private inputAudioContext: AudioContext | null = null;
    private outputAudioContext: AudioContext | null = null;
    private outputNode: GainNode | null = null;
    private analyser: AnalyserNode | null = null;
    private nextStartTime: number = 0;
    private sources: Set<AudioBufferSourceNode> = new Set();
    private dataArray: Uint8Array | null = null;
    private onTextOutputChunk: ((text: string) => void) | null = null;
    
    constructor(private onTranscription: (inText: string, outText: string) => void) {}

    async connect(config: LiveConfig) {
        const ai = getAI();
        const model = 'gemini-2.5-flash-native-audio-preview-09-2025';
        this.onTextOutputChunk = config.onTextOutputChunk || null;

        try {
            this.inputAudioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
            this.outputAudioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            
            if (this.outputAudioContext.state === 'suspended') await this.outputAudioContext.resume();

            this.outputNode = this.outputAudioContext.createGain();
            this.outputNode.connect(this.outputAudioContext.destination);

            this.analyser = this.outputAudioContext.createAnalyser();
            this.analyser.fftSize = 256;
            this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
            this.outputNode.connect(this.analyser);

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            this.sessionPromise = ai.live.connect({
                model,
                callbacks: {
                    onopen: () => {
                        if (!this.inputAudioContext) return;
                        const source = this.inputAudioContext.createMediaStreamSource(stream);
                        const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
                        scriptProcessor.onaudioprocess = (e) => {
                            if (!this.sessionPromise) return; 
                            const inputData = e.inputBuffer.getChannelData(0);
                            const pcmBlob = this.createBlob(inputData);
                            this.sessionPromise!.then(session => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            }).catch(err => console.error("Session send error", err));
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(this.inputAudioContext.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // 1. Audio Output
                        const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (audioData && !config.suppressPlayback && this.outputAudioContext && this.outputNode) {
                            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
                            const audioBuffer = await this.decodeAudioData(
                                this.decode(audioData),
                                this.outputAudioContext,
                                24000,
                                1
                            );
                            const source = this.outputAudioContext.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(this.outputNode);
                            source.addEventListener('ended', () => this.sources.delete(source));
                            source.start(this.nextStartTime);
                            this.nextStartTime += audioBuffer.duration;
                            this.sources.add(source);
                        }

                        // 2. Transcription
                        if (message.serverContent?.outputTranscription?.text && this.onTextOutputChunk) {
                            this.onTextOutputChunk(message.serverContent.outputTranscription.text);
                        }

                        let inText = message.serverContent?.inputTranscription?.text || '';
                        let outText = message.serverContent?.outputTranscription?.text || '';
                        if (inText || outText) this.onTranscription(inText, outText);

                        // 3. Interruption
                        if (message.serverContent?.interrupted) {
                            this.sources.forEach(s => s.stop());
                            this.sources.clear();
                            this.nextStartTime = 0;
                        }
                    },
                    onerror: (e) => console.error("Live API Error", e),
                    onclose: () => console.log('Live Session Closed')
                },
                config: {
                    responseModalities: [Modality.AUDIO], // Must be AUDIO
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName || 'Zephyr' } }
                    },
                    systemInstruction: config.systemInstruction || "You are a warm, engaging biographer.",
                    inputAudioTranscription: {},
                    outputAudioTranscription: {} 
                }
            });

            await this.sessionPromise;
        } catch (error) {
            console.error("Connection failed", error);
            await this.disconnect(); 
            throw error;
        }
    }

    async disconnect() {
        if (this.sessionPromise) {
            try {
                const session = await this.sessionPromise;
                if (session && typeof session.close === 'function') session.close();
            } catch (e) { console.log("Error closing session", e); }
        }
        try { await this.inputAudioContext?.close(); } catch {}
        try { await this.outputAudioContext?.close(); } catch {}

        this.sessionPromise = null;
        this.inputAudioContext = null;
        this.outputAudioContext = null;
        this.outputNode = null;
        this.analyser = null;
        this.nextStartTime = 0;
        this.sources.forEach(s => s.stop());
        this.sources.clear();
    }

    async playExternalAudio(blob: Blob) {
        if (!this.outputAudioContext || !this.outputNode) return;
        try {
            const arrayBuffer = await blob.arrayBuffer();
            const audioBuffer = await this.outputAudioContext.decodeAudioData(arrayBuffer);
            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
            const source = this.outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(this.outputNode);
            source.addEventListener('ended', () => this.sources.delete(source));
            source.start(this.nextStartTime);
            this.nextStartTime += audioBuffer.duration;
            this.sources.add(source);
        } catch (e) { console.error("External audio playback error", e); }
    }

    getVolume(): number {
        if (!this.analyser || !this.dataArray) return 0;
        this.analyser.getByteFrequencyData(this.dataArray);
        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) sum += this.dataArray[i];
        return sum / this.dataArray.length;
    }

    private createBlob(data: Float32Array): { data: string, mimeType: string } {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) int16[i] = data[i] * 32768;
        let binary = '';
        const bytes = new Uint8Array(int16.buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
        return { data: btoa(binary), mimeType: 'audio/pcm;rate=16000' };
    }

    private decode(base64: string) {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
        return bytes;
    }

    private async decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = buffer.getChannelData(channel);
            for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
        return buffer;
    }
}