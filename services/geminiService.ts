import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";

// Initialize the API client
// Note: We create a fresh instance in critical functions to ensure key validity if changed via UI
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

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
        
        // Check if error is retryable (Network, 503 Service Unavailable, 429 Too Many Requests)
        const msg = error.message?.toLowerCase() || '';
        const isRetryable = msg.includes('fetch failed') || msg.includes('503') || msg.includes('429') || msg.includes('overloaded');
        
        if (!isRetryable) throw error;

        console.warn(`Operation failed, retrying in ${delay}ms... (${retries} attempts left)`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return withRetry(operation, retries - 1, delay * 2);
    }
};

export const playPCMData = async (base64Data: string, sampleRate = 24000) => {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate });
        const binaryString = atob(base64Data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        
        const dataInt16 = new Int16Array(bytes.buffer);
        const buffer = audioContext.createBuffer(1, dataInt16.length, sampleRate);
        const channelData = buffer.getChannelData(0);
        
        for (let i = 0; i < dataInt16.length; i++) {
            channelData[i] = dataInt16[i] / 32768.0;
        }

        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        source.start();
        return source;
    } catch (e) {
        console.error("Audio playback error:", e);
        throw e;
    }
};

// --- CHAT (Gemini 3 Pro) ---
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
          systemInstruction: systemInstruction || "You are the digital avatar of the user, created to preserve their legacy. You share their values, stories, and wisdom. Be empathetic, thoughtful, and authentic.",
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

// --- DAILY QUOTE GENERATION ---
export const generateDailyQuote = async (archetype: string, name: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash"; // Flash is sufficient for quotes

        const prompt = `Generate a short, profound, and personalized daily motivational quote for someone named ${name} who identifies with the archetype of "${archetype}". 
        The quote should inspire them to build their legacy. 
        Return ONLY the quote text. No quotation marks, no preamble.`;

        const response = await ai.models.generateContent({
            model,
            contents: prompt
        });

        return response.text.trim();
    });
};

// --- PERSONALITY ANALYSIS (Gemini 3 Pro) ---
export const analyzePersonality = async (answers: string[]) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-3-pro-preview";

        const prompt = `
        You are an expert psychologist and biographer specializing in digital legacy. 
        Analyze the following answers provided by a user during their onboarding assessment.
        
        User Answers:
        ${answers.map((a, i) => `${i + 1}. ${a}`).join('\n')}
        
        Based on these answers, identify their "Legacy Archetype" (e.g., The Sage, The Guardian, The Visionary, The Heart, The Creator, The Adventurer, The Architect).
        Provide a deep, empathetic description of their personality, core values, and what kind of legacy they are likely building.
        Identify 3 key personality traits.
        Finally, recommend the best feature for them to start with:
        - "LIVE_AVATAR" (if they are talkative, reflective, or have many stories)
        - "IMAGE_STUDIO" (if they are visual, artistic, or detail-oriented)
        - "MEMORY_CAPSULES" (if they are future-oriented, protective, or sentimental)

        Return the result in strictly valid JSON format:
        {
        "archetype": "string",
        "traits": ["string", "string", "string"],
        "description": "string",
        "suggestedFeature": "string"
        }
        `;

        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                thinkingConfig: { thinkingBudget: 1024 } // Use thinking to ensure deep psychological analysis
            }
        });

        const text = response.text;
        if (!text) throw new Error("No analysis generated");
        
        // Ensure clean JSON parsing
        const jsonStr = text.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonStr);
    });
};

// --- ANALYSIS (Gemini 3 Pro) ---
export const analyzeImage = async (base64Image: string, prompt: string = "Analyze this image in detail.") => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-3-pro-preview";

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: 'image/png',
                            data: base64Image
                        }
                    },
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
                    {
                        inlineData: {
                            mimeType: mimeType,
                            data: base64Video
                        }
                    },
                    { text: prompt }
                ]
            }
        });
        return response.text || "No analysis generated.";
    });
};

// --- VOICE & AUDIO (Gemini 2.5 Flash) ---
export const transcribeAudio = async (base64Audio: string, mimeType: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash";

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: mimeType,
                            data: base64Audio
                        }
                    },
                    { text: "Transcribe this audio exactly as spoken." }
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

// --- SEARCH GROUNDING (Gemini 2.5 Flash) ---
export const searchWorldInfo = async (query: string) => {
  return withRetry(async () => {
      const ai = getAI();
      const model = "gemini-2.5-flash";

      const response = await ai.models.generateContent({
          model,
          contents: query,
          config: {
          tools: [{ googleSearch: {} }],
          },
      });

      const text = response.text;
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      const urls = groundingChunks
          .map((chunk: any) => chunk.web)
          .filter((web: any) => web)
          .map((web: any) => ({ uri: web.uri, title: web.title }));

      return { text, urls };
  });
};

// --- MAPS GROUNDING (Gemini 2.5 Flash) ---
export const findPlaces = async (query: string, userLocation?: { lat: number; lng: number }) => {
  return withRetry(async () => {
      const ai = getAI();
      const model = "gemini-2.5-flash";

      const config: any = {
        tools: [{ googleMaps: {} }],
      };

      if (userLocation) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: userLocation.lat,
              longitude: userLocation.lng
            }
          }
        };
      }

      const response = await ai.models.generateContent({
          model,
          contents: query,
          config,
      });

      const text = response.text;
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      const urls: {uri: string; title: string}[] = [];

      groundingChunks.forEach((chunk: any) => {
          if (chunk.web?.uri) {
              urls.push({ uri: chunk.web.uri, title: chunk.web.title || "Web Source" });
          }
          if (chunk.maps?.uri) {
              urls.push({ uri: chunk.maps.uri, title: chunk.maps.title || "Map Location" });
          }
      });

      return { text, urls };
  });
};

// --- IMAGE GENERATION (Gemini 3 Pro Image) ---
export const generateLegacyImage = async (
    prompt: string, 
    size: '1K' | '2K' | '4K' = '1K',
    aspectRatio: "1:1" | "3:4" | "4:3" | "16:9" | "9:16" = "1:1"
) => {
    // Check Key - Not wrapped in retry to avoid multi-prompts
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
             await window.aistudio.openSelectKey();
        }
    }

    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-3-pro-image-preview";

        const response = await ai.models.generateContent({
            model,
            contents: { parts: [{ text: prompt }] },
            config: {
                imageConfig: {
                    imageSize: size,
                    aspectRatio: aspectRatio
                }
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        throw new Error("No image data received from the model.");
    });
};

// --- 3D AVATAR GENERATION FLOW ---
export const generate3DAvatarFromImage = async (base64Image: string): Promise<string> => {
    // 1. Analyze the facial features
    const analysisPrompt = "Analyze this face for a 3D character creation. Describe age, gender, ethnicity, skin tone, eye color, hair color and style, facial hair, glasses, and key facial structure features. Keep it descriptive but concise.";
    
    let analysis = "";
    try {
        analysis = await analyzeImage(base64Image, analysisPrompt);
    } catch (e) {
        throw new Error("Unable to analyze face. Please ensure the photo is clear and well-lit.");
    }
    
    // 2. Generate a 3D render
    const generationPrompt = `Generate a high-quality 3D avatar in a Pixar/Disney animation style based on this description: ${analysis}.
    
    Key Visual Details:
    - Style: High-end 3D character render, Unreal Engine 5, 8k resolution.
    - Expression: Friendly, approachable, warm smile, looking at camera.
    - Lighting: Cinematic studio lighting, soft rim light, global illumination.
    - Materials: Subsurface scattering for skin, realistic hair texture.
    - Background: Soft, neutral gradient (slate/blue/grey) to emphasize the character.
    - Framing: Head and shoulders portrait, center composition.
    
    Ensure the character retains the key identity features (hair, skin, eyes, glasses) described.`;
    
    return generateLegacyImage(generationPrompt, '1K', '1:1');
}

// --- IMAGE EDITING (Gemini 2.5 Flash Image) ---
export const editLegacyImage = async (base64Image: string, prompt: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const model = "gemini-2.5-flash-image"; 

        const response = await ai.models.generateContent({
            model,
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: 'image/png',
                            data: base64Image
                        }
                    },
                    { text: prompt }
                ]
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        throw new Error("Model did not return an edited image.");
    });
};

// --- VEO VIDEO GENERATION ---
export const generateVeoVideo = async (
    prompt: string, 
    aspectRatio: '16:9' | '9:16', 
    imageBytes?: string
) => {
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await window.aistudio.openSelectKey();
        }
    }

    const ai = getAI();
    const model = 'veo-3.1-fast-generate-preview';

    let config: any = {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
    };

    let operation;
    
    if (imageBytes) {
        operation = await ai.models.generateVideos({
            model,
            prompt,
            image: {
                imageBytes,
                mimeType: 'image/png'
            },
            config
        });
    } else {
        operation = await ai.models.generateVideos({
            model,
            prompt,
            config
        });
    }

    // Poll for completion with safety timeout (2 minutes)
    const startTime = Date.now();
    const TIMEOUT = 120000; 

    while (!operation.done) {
        if (Date.now() - startTime > TIMEOUT) {
            throw new Error("Video generation timed out.");
        }
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation completed but returned no URI.");
    
    return `${videoUri}&key=${process.env.API_KEY}`;
};


// --- LIVE API (AUDIO) ---
export class LiveClient {
    private sessionPromise: Promise<any> | null = null;
    private inputAudioContext: AudioContext | null = null;
    private outputAudioContext: AudioContext | null = null;
    private nextStartTime: number = 0;
    private sources: Set<AudioBufferSourceNode> = new Set();
    
    constructor(private onTranscription: (inText: string, outText: string) => void) {}

    async connect(systemInstruction?: string, voiceName: string = 'Zephyr') {
        const ai = getAI();
        const model = 'gemini-2.5-flash-native-audio-preview-09-2025';

        try {
            this.inputAudioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
            this.outputAudioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            
            // Resume context immediately in case of user gesture policy
            if (this.outputAudioContext.state === 'suspended') {
                await this.outputAudioContext.resume();
            }

            const outputNode = this.outputAudioContext.createGain();
            outputNode.connect(this.outputAudioContext.destination);

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            this.sessionPromise = ai.live.connect({
                model,
                callbacks: {
                    onopen: () => {
                        if (!this.inputAudioContext) return;
                        const source = this.inputAudioContext.createMediaStreamSource(stream);
                        const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
                        scriptProcessor.onaudioprocess = (e) => {
                            if (!this.sessionPromise) return; // Disconnected
                            const inputData = e.inputBuffer.getChannelData(0);
                            const pcmBlob = this.createBlob(inputData);
                            this.sessionPromise.then(session => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            }).catch(err => console.error("Session send error", err));
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(this.inputAudioContext.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // Audio Output
                        const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (audioData && this.outputAudioContext) {
                            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
                            const audioBuffer = await this.decodeAudioData(
                                this.decode(audioData),
                                this.outputAudioContext,
                                24000,
                                1
                            );
                            const source = this.outputAudioContext.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputNode);
                            source.addEventListener('ended', () => this.sources.delete(source));
                            source.start(this.nextStartTime);
                            this.nextStartTime += audioBuffer.duration;
                            this.sources.add(source);
                        }

                        // Transcription
                        let inText = '';
                        let outText = '';
                        if (message.serverContent?.inputTranscription) {
                            inText = message.serverContent.inputTranscription.text || '';
                        }
                        if (message.serverContent?.outputTranscription) {
                            outText = message.serverContent.outputTranscription.text || '';
                        }
                        if (inText || outText) {
                            this.onTranscription(inText, outText);
                        }

                        // Interruption
                        if (message.serverContent?.interrupted) {
                            this.sources.forEach(s => s.stop());
                            this.sources.clear();
                            this.nextStartTime = 0;
                        }
                    },
                    onerror: (e) => {
                        console.error("Live API Error", e);
                        throw new Error("Live session error");
                    },
                    onclose: () => console.log('Live Session Closed')
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } }
                    },
                    systemInstruction: systemInstruction || "You are a warm, engaging biographer. You are interviewing the user to learn about their life story. Ask insightful questions.",
                    inputAudioTranscription: {},
                    outputAudioTranscription: {}
                }
            });

            await this.sessionPromise;
        } catch (error) {
            console.error("Connection failed", error);
            await this.disconnect(); // Cleanup
            throw error;
        }
    }

    async disconnect() {
        if (this.sessionPromise) {
            try {
                const session = await this.sessionPromise;
                if (session && typeof session.close === 'function') {
                    session.close();
                }
            } catch (e) {
                console.log("Error closing session", e);
            }
        }
        
        if (this.inputAudioContext) {
            try { await this.inputAudioContext.close(); } catch {}
        }
        if (this.outputAudioContext) {
             try { await this.outputAudioContext.close(); } catch {}
        }

        this.sessionPromise = null;
        this.inputAudioContext = null;
        this.outputAudioContext = null;
        this.nextStartTime = 0;
        this.sources.forEach(s => s.stop());
        this.sources.clear();
    }

    private createBlob(data: Float32Array): { data: string, mimeType: string } {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        let binary = '';
        const bytes = new Uint8Array(int16.buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return {
            data: btoa(binary),
            mimeType: 'audio/pcm;rate=16000'
        };
    }

    private decode(base64: string) {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    }

    private async decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = buffer.getChannelData(channel);
            for (let i = 0; i < frameCount; i++) {
                channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
            }
        }
        return buffer;
    }
}
