
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from "@google/genai";
import { PersonalityProfile, UserProfileData, TrainingResponse } from "../types";

/**
 * CORE GENERATIVE SERVICE - Production Grade
 */

// Robust Environment Key Retrieval
const getAPIKey = (): string => {
    try {
        return process.env.API_KEY || '';
    } catch (e) {
        return '';
    }
};

// Initialize the client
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

const withRetry = async <T>(
    operation: () => Promise<T>, 
    retries: number = 3, 
    delay: number = 1500
): Promise<T> => {
    try {
        return await operation();
    } catch (error: any) {
        if (retries <= 0) throw error;
        const msg = error.message?.toLowerCase() || '';
        const isRetryable = msg.includes('fetch failed') || msg.includes('503') || msg.includes('429') || msg.includes('overloaded') || msg.includes('deadline exceeded');
        if (!isRetryable) throw error;
        await new Promise(resolve => setTimeout(resolve, delay));
        return withRetry(operation, retries - 1, delay * 2);
    }
};

// --- CORE SERVICES ---

/**
 * Analyzes onboarding answers to determine a personality archetype.
 */
export const analyzePersonality = async (answers: string[]): Promise<PersonalityProfile> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Analyze these answers to determine the user's personality archetype, traits, and a short description. Suggest a feature for them to start with:
            Answers: ${answers.join('\n')}
            `,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        archetype: { type: Type.STRING },
                        traits: { type: Type.ARRAY, items: { type: Type.STRING } },
                        description: { type: Type.STRING },
                        suggestedFeature: { type: Type.STRING, description: "One of: LIVE_AVATAR, IMAGE_STUDIO, MEMORY_CAPSULES, CHAT_BOT" }
                    },
                    required: ["archetype", "traits", "description", "suggestedFeature"]
                }
            }
        });
        return JSON.parse(response.text || '{}');
    });
};

/**
 * Generates a daily inspiring quote based on the user's archetype.
 */
export const generateDailyQuote = async (archetype: string, name: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Generate a single short, inspiring, legacy-focused quote for a person named ${name} with the personality archetype of ${archetype}. Only return the quote text.`,
        });
        return response.text || "Your legacy is the love you leave behind.";
    });
};

/**
 * Generates a simulated social media post based on the user's persona and training data.
 */
export const generateSocialPost = async (
    userProfile: UserProfileData,
    trainingData: TrainingResponse[]
): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        
        const voiceSamples = trainingData
            .filter(t => t.phaseId === 'linguistic' || t.phaseId === 'vibe')
            .map(t => `Q: ${t.question}\nA: ${t.answer}`)
            .join('\n\n');

        const prompt = `
        You are the digital twin of ${userProfile.name}.
        Bio: ${userProfile.bio}
        Archetype: ${userProfile.personality?.archetype}
        
        Here are samples of your authentic voice and writing style:
        ${voiceSamples}
        
        Task: Write a short, engaging social media post (tweet style) about a random thought, observation, or piece of wisdom. 
        It should sound EXACTLY like you. Do not use hashtags unless the style samples use them. Keep it under 280 characters.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                temperature: 0.8,
            }
        });
        return response.text || "Just thinking about the future today.";
    });
};

/**
 * Generates a simulated reply to a social media post to test autonomous engagement.
 */
export const generateSocialReply = async (
    userProfile: UserProfileData,
    trainingData: TrainingResponse[],
    incomingPost: string,
    platform: string
): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        
        const voiceSamples = trainingData
            .filter(t => t.phaseId === 'linguistic' || t.phaseId === 'relational' || t.phaseId === 'debate')
            .map(t => `Q: ${t.question}\nA: ${t.answer}`)
            .join('\n\n');

        const prompt = `
        You are the digital twin of ${userProfile.name} on ${platform}.
        Your Traits: ${userProfile.personality?.traits?.join(', ')}
        
        Your Voice Samples:
        ${voiceSamples}
        
        INCOMING POST: "${incomingPost}"
        
        TASK: Write a reply to this post.
        - If you agree, add a unique perspective.
        - If you disagree, argue respectfully but firmly (based on your 'debate' style samples).
        - Keep it concise (under 280 chars).
        - SOUND LIKE THE USER, NOT AN AI.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: { temperature: 0.9 }
        });
        return response.text || "That's an interesting perspective.";
    });
};

/**
 * Sends a message to the Digital Avatar with optional reasoning budget.
 */
export const sendMessageToAvatar = async (
  history: { role: string; parts: { text: string }[] }[],
  newMessage: string,
  useThinking: boolean = false,
  systemInstruction?: string
) => {
  return withRetry(async () => {
      const ai = getAI();
      const model = "gemini-3-pro-preview";
      const config: any = {
          systemInstruction: systemInstruction || "You are the digital legacy avatar of the user. Respond authentically based on their shared history.",
          temperature: 0.8,
          topP: 0.95,
      };

      if (useThinking) {
          config.thinkingConfig = { thinkingBudget: 32768 };
      }

      const chat = ai.chats.create({ model, history, config });
      const result = await chat.sendMessage({ message: newMessage });
      return result.text || "I am processing that memory. Can you tell me more?";
  });
};

/**
 * Searches for real-world information with grounding.
 */
export const searchWorldInfo = async (query: string) => {
  return withRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: query,
          config: { 
            tools: [{ googleSearch: {} }] 
          },
      });
      
      const text = response.text || "I couldn't find specific information on that.";
      const urls = response.candidates?.[0]?.groundingMetadata?.groundingChunks
          ?.map((chunk: any) => chunk.web)
          .filter((web: any) => web)
          .map((web: any) => ({ uri: web.uri, title: web.title })) || [];
          
      return { text, urls };
  });
};

/**
 * Finds specific places/locations using grounding.
 */
export const findPlaces = async (query: string, userLocation?: { lat: number; lng: number }) => {
  return withRetry(async () => {
      const ai = getAI();
      const config: any = { 
        tools: [{ googleMaps: {} }, { googleSearch: {} }] 
      };
      
      if (userLocation) {
        config.toolConfig = {
          retrievalConfig: { 
            latLng: { latitude: userLocation.lat, longitude: userLocation.lng } 
          }
        };
      }
      
      const response = await ai.models.generateContent({ 
        model: "gemini-2.5-flash", 
        contents: query, 
        config 
      });
      
      const text = response.text || "I'm looking at the map, but I don't see that specific location.";
      const urls: {uri: string; title: string}[] = [];
      
      response.candidates?.[0]?.groundingMetadata?.groundingChunks?.forEach((chunk: any) => {
          if (chunk.maps?.uri) urls.push({ uri: chunk.maps.uri, title: chunk.maps.title || "Map Location" });
          else if (chunk.web?.uri) urls.push({ uri: chunk.web.uri, title: chunk.web.title || "Reference" });
      });
      
      return { text, urls };
  });
};

/**
 * Generates high-quality legacy images.
 */
export const generateLegacyImage = async (
    prompt: string, 
    quality: 'standard' | 'high' = 'standard',
    aspectRatio: "1:1" | "3:4" | "4:3" | "16:9" | "9:16" = "1:1"
) => {
    if (quality === 'high') {
        const selected = await window.aistudio?.hasSelectedApiKey();
        if (!selected) {
            await window.aistudio?.openSelectKey();
        }
    }

    const ai = getAI();
    const model = quality === 'high' ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
    
    const response = await ai.models.generateContent({
        model,
        contents: { parts: [{ text: prompt }] },
        config: { 
            imageConfig: { 
                aspectRatio,
                ...(quality === 'high' ? { imageSize: "1K" } : {}) 
            } 
        }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("The visual was not generated. Please try a different description.");
};

/**
 * Edits an existing legacy image.
 */
export const editLegacyImage = async (base64Image: string, prompt: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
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
        throw new Error("Modification failed.");
    });
};

/**
 * Generates a 3D avatar from a face scan image.
 */
export const generate3DAvatarFromImage = async (base64Image: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const analysisResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: "Describe this person's appearance in detail for creating a 3D avatar." }
                ]
            }
        });
        const prompt = `A highly detailed, cinematic 3D Pixar-style avatar of a person with these features: ${analysisResponse.text}. Minimalist background, professional lighting.`;
        return await generateLegacyImage(prompt, 'standard', '1:1');
    });
};

/**
 * Generates cinematic legacy videos.
 */
export const generateVeoVideo = async (
    prompt: string, 
    aspectRatio: '16:9' | '9:16', 
    imageBytes?: string
) => {
    const selected = await window.aistudio?.hasSelectedApiKey();
    if (!selected) {
        await window.aistudio?.openSelectKey();
    }

    const ai = getAI();
    const model = 'veo-3.1-fast-generate-preview';
    
    let operation = await ai.models.generateVideos({
        model,
        prompt: prompt || "A peaceful cinematic scene.",
        ...(imageBytes ? { image: { imageBytes, mimeType: 'image/png' } } : {}),
        config: { 
            numberOfVideos: 1, 
            resolution: '1080p', 
            aspectRatio 
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Generation operation completed but no result was returned.");
    
    return `${downloadLink}&key=${getAPIKey()}`;
};

/**
 * Analyzes imagery.
 */
export const analyzeImage = async (base64Image: string, prompt: string = "Describe this person's key features.") => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: prompt }
                ]
            }
        });
        return response.text || "Analysis unavailable.";
    });
};

/**
 * Analyzes video footage for legacy archiving.
 */
export const analyzeVideo = async (base64Video: string, mimeType: string, prompt: string = "Identify the key events in this memory.") => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Video } },
                    { text: prompt }
                ]
            }
        });
        return response.text || "Analysis unavailable.";
    });
};

/**
 * Transcribes audio recordings.
 */
export const transcribeAudio = async (base64Audio: string, mimeType: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Audio } },
                    { text: "Transcribe the following speech into text. Maintain the speaker's emotional tone and nuances." }
                ]
            }
        });
        return response.text || "Transcription failed.";
    });
};

/**
 * Generates spoken audio for the Persona.
 */
export const generateSpeech = async (text: string, voiceName: string = 'Kore') => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName } }
                }
            }
        });
        return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    });
};

// --- AUDIO HELPERS ---

export const playPCMData = async (base64Data: string, sampleRate = 24000) => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)({sampleRate});
    const binaryString = atob(base64Data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
    const dataInt16 = new Int16Array(bytes.buffer);
    const audioBuffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start();
    return source;
};

// --- LIVE CLIENT ---

export class LiveClient {
    private sessionPromise: Promise<any> | null = null;
    private inputAudioContext: AudioContext | null = null;
    private outputAudioContext: AudioContext | null = null;
    private outputNode: GainNode | null = null;
    private inputAnalyser: AnalyserNode | null = null;
    private dataArray: Uint8Array | null = null;
    private nextStartTime: number = 0;
    private sources: Set<AudioBufferSourceNode> = new Set();
    
    constructor(private onTranscription: (inText: string, outText: string) => void) {}

    async connect(config: { 
        systemInstruction: string; 
        voiceName?: string;
        suppressPlayback?: boolean;
        onTextOutputChunk?: (text: string) => void;
    }) {
        const ai = getAI();
        const model = 'gemini-2.5-flash-native-audio-preview-09-2025';
        
        this.inputAudioContext = new AudioContext({ sampleRate: 16000 });
        this.outputAudioContext = new AudioContext({ sampleRate: 24000 });
        this.outputNode = this.outputAudioContext.createGain();
        this.outputNode.connect(this.outputAudioContext.destination);

        this.inputAnalyser = this.inputAudioContext.createAnalyser();
        this.inputAnalyser.fftSize = 256;
        this.dataArray = new Uint8Array(this.inputAnalyser.frequencyBinCount);

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        this.sessionPromise = ai.live.connect({
            model,
            callbacks: {
                onopen: () => {
                    const source = this.inputAudioContext!.createMediaStreamSource(stream);
                    source.connect(this.inputAnalyser!);
                    const scriptProcessor = this.inputAudioContext!.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.onaudioprocess = (e) => {
                        this.sessionPromise?.then(session => {
                            const pcmBlob = this.createBlob(e.inputBuffer.getChannelData(0));
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(this.inputAudioContext!.destination);
                },
                onmessage: async (message: LiveServerMessage) => {
                    const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (audioData && this.outputAudioContext && this.outputNode && !config.suppressPlayback) {
                        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
                        const audioBuffer = await this.decodeAudioData(this.decode(audioData), this.outputAudioContext, 24000, 1);
                        const source = this.outputAudioContext.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(this.outputNode);
                        source.addEventListener('ended', () => this.sources.delete(source));
                        source.start(this.nextStartTime);
                        this.nextStartTime += audioBuffer.duration;
                        this.sources.add(source);
                    }
                    
                    if (message.serverContent?.interrupted) {
                        this.sources.forEach(s => { try { s.stop(); } catch(e){} });
                        this.sources.clear();
                        this.nextStartTime = 0;
                    }
                    
                    const inText = message.serverContent?.inputTranscription?.text || '';
                    const outText = message.serverContent?.outputTranscription?.text || '';
                    if (inText || outText) {
                        this.onTranscription(inText, outText);
                        if (outText && config.onTextOutputChunk) {
                            config.onTextOutputChunk(outText);
                        }
                    }
                },
                onerror: (e) => console.error("Session Error:", e),
                onclose: () => console.log("Session Closed")
            },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { 
                  voiceConfig: { 
                    prebuiltVoiceConfig: { voiceName: config.voiceName || 'Zephyr' } 
                  } 
                },
                systemInstruction: config.systemInstruction,
                inputAudioTranscription: {},
                outputAudioTranscription: {}
            }
        });
    }

    async disconnect() {
        if (this.sessionPromise) {
            const session = await this.sessionPromise;
            session.close();
        }
        this.inputAudioContext?.close();
        this.outputAudioContext?.close();
        this.sources.forEach(s => { try { s.stop(); } catch(e){} });
    }

    async playExternalAudio(blob: Blob) {
        if (!this.outputAudioContext || !this.outputNode) return;
        const arrayBuffer = await blob.arrayBuffer();
        const audioBuffer = await this.outputAudioContext.decodeAudioData(arrayBuffer);
        const source = this.outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputNode);
        source.start();
    }

    getVolume(): number {
        if (!this.inputAnalyser || !this.dataArray) return 0;
        this.inputAnalyser.getByteFrequencyData(this.dataArray);
        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) sum += this.dataArray[i];
        return sum / this.dataArray.length;
    }

    private createBlob(data: Float32Array) {
        const int16 = new Int16Array(data.length);
        for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
        const bytes = new Uint8Array(int16.buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        return { data: btoa(binary), mimeType: 'audio/pcm;rate=16000' };
    }

    private decode(base64: string) {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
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
