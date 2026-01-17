
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from "@google/genai";
import { PersonalityProfile, UserProfileData, TrainingResponse, SoulMetrics, JournalEntry } from "../types";

// Base64 helper functions as per guidelines
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encodeBase64(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const getAPIKey = (): string => {
    try {
        return process.env.API_KEY || '';
    } catch (e) {
        return '';
    }
};

const getAI = () => new GoogleGenAI({ apiKey: getAPIKey() });

const withRetry = async <T>(
    operation: () => Promise<T>, 
    retries: number = 3, 
    delay: number = 1500
): Promise<T> => {
    try {
        return await operation();
    } catch (error: any) {
        const msg = error.message?.toLowerCase() || '';
        
        if (msg.includes('requested entity was not found') || msg.includes('api key')) {
            if (typeof window !== 'undefined' && window.aistudio) {
                await window.aistudio.openSelectKey();
                return await operation();
            }
        }

        if (retries <= 0) throw error;
        const isRetryable = msg.includes('fetch failed') || msg.includes('503') || msg.includes('429') || msg.includes('overloaded') || msg.includes('deadline exceeded');
        if (!isRetryable) throw error;
        await new Promise(resolve => setTimeout(resolve, delay));
        return withRetry(operation, retries - 1, delay * 2);
    }
};

export const semanticSearchJournal = async (entries: JournalEntry[], query: string): Promise<string[]> => {
    return withRetry(async () => {
        const ai = getAI();
        const context = entries.map(e => `[ID: ${e.id}] Title: ${e.title}. Content: ${e.content}`).join('\n---\n');
        
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `The following is a user's digital legacy journal. 
            User Query: "${query}"
            
            Identify the IDs of the journal entries that most closely match the *emotional* or *conceptual* intent of the query. 
            Return ONLY a comma-separated list of IDs. No text.
            
            Journal Entries:
            ${context}
            `,
        });

        const text = response.text?.trim() || '';
        return text.split(',').map(s => s.trim()).filter(s => s.length > 0);
    });
};

export const generateAppLogo = async (): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const prompt = "A ultra-premium, minimalist logo for an AI app named 'Ilive' focused on digital legacy. The design should feature a singular, elegant icon: a stylized infinity symbol made of golden liquid neural paths on a deep obsidian black background. Symmetrical, centered, high contrast, cinematic lighting, 4k resolution.";
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { imageConfig: { aspectRatio: "1:1" } }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
        throw new Error("Logo generation failed.");
    });
};

export const analyzePersonality = async (answers: string[]): Promise<PersonalityProfile> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        archetype: { type: Type.STRING },
                        traits: { type: Type.ARRAY, items: { type: Type.STRING } },
                        description: { type: Type.STRING },
                        suggestedFeature: { type: Type.STRING }
                    },
                    required: ["archetype", "traits", "description", "suggestedFeature"]
                }
            },
            contents: `Analyze: ${answers.join('\n')}`,
        });
        return JSON.parse(response.text || '{}');
    });
};

export const generateSoulManifesto = async (responses: TrainingResponse[]): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const prompt = `Write a 200-word "Soul Manifesto" based on: ${responses.map(r => r.answer).join(' ')}`;
        const response = await ai.models.generateContent({ model: "gemini-3-flash-preview", contents: prompt });
        return response.text || "";
    });
};

export const generateDailyQuote = async (archetype: string, name: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Short legacy quote for ${name} (${archetype}). Quote only.`,
        });
        return response.text || "";
    });
};

export const sendMessageToAvatar = async (history: any[], newMessage: string, useThinking: boolean = false, systemInstruction?: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const config: any = { systemInstruction, temperature: 0.8 };
        if (useThinking) config.thinkingConfig = { thinkingBudget: 4000 };
        const chat = ai.chats.create({ model: "gemini-3-pro-preview", history, config });
        const result = await chat.sendMessage({ message: newMessage });
        return result.text || "";
    });
};

export const searchWorldInfo = async (query: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: query,
            config: { tools: [{ googleSearch: {} }] },
        });
        const urls = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web).filter(Boolean).map((w: any) => ({ uri: w.uri, title: w.title })) || [];
        return { text: response.text || "", urls };
    });
};

export const findPlaces = async (query: string, userLocation?: { lat: number; lng: number }) => {
    return withRetry(async () => {
        const ai = getAI();
        const config: any = { tools: [{ googleMaps: {} }] };
        if (userLocation) config.toolConfig = { retrievalConfig: { latLng: { latitude: userLocation.lat, longitude: userLocation.lng } } };
        const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: query, config });
        const urls: any[] = [];
        response.candidates?.[0]?.groundingMetadata?.groundingChunks?.forEach((c: any) => {
            if (c.maps?.uri) urls.push({ uri: c.maps.uri, title: c.maps.title });
        });
        return { text: response.text || "", urls };
    });
};

export const generateLegacyImage = async (prompt: string, quality: 'standard' | 'high' = 'standard', aspectRatio: string = "1:1") => {
    const ai = getAI();
    const model = quality === 'high' ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
    const response = await ai.models.generateContent({
        model,
        contents: { parts: [{ text: prompt }] },
        config: { imageConfig: { aspectRatio: aspectRatio as any } }
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("Generation failed.");
};

// Fixed: Added analyzeVideo
export const analyzeVideo = async (base64Video: string, mimeType: string, prompt: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: {
                parts: [
                    { inlineData: { mimeType, data: base64Video } },
                    { text: prompt }
                ]
            }
        });
        return response.text?.trim() || "Analysis failed.";
    });
};

// Fixed: Added editLegacyImage
export const editLegacyImage = async (base64Image: string, prompt: string): Promise<string> => {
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
        throw new Error("Image edit failed.");
    });
};

// Fixed: Added analyzeImage
export const analyzeImage = async (base64Image: string, prompt: string): Promise<string> => {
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
        return response.text?.trim() || "Analysis failed.";
    });
};

// Fixed: Added transcribeAudio
export const transcribeAudio = async (base64Audio: string, mimeType: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: {
                parts: [
                    { inlineData: { mimeType, data: base64Audio } },
                    { text: "Transcribe the following speech perfectly." }
                ]
            }
        });
        return response.text?.trim() || "Transcription failed.";
    });
};

// Fixed: Added generateSocialPost
export const generateSocialPost = async (profile: UserProfileData, training: TrainingResponse[], query?: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const context = training.map(t => `Q: ${t.question} A: ${t.answer}`).join('\n');
        const prompt = `Write a social media post as ${profile.name} (${profile.personality?.archetype}). 
        Bio: ${profile.bio}
        Context: ${context}
        ${query ? `Subject: ${query}` : "Topic: Life and legacy."}
        Post should be authentic and reflect the user's personality.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt
        });
        return response.text?.trim() || "";
    });
};

// Fixed: Added generateSocialReply
export const generateSocialReply = async (profile: UserProfileData, training: TrainingResponse[], postContent: string, platform: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const context = training.map(t => `Q: ${t.question} A: ${t.answer}`).join('\n');
        const prompt = `Draft a reply to the following post on ${platform} as ${profile.name} (${profile.personality?.archetype}). 
        Post: "${postContent}"
        Bio: ${profile.bio}
        Context: ${context}
        The reply should be natural and reflect the user's personality.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt
        });
        return response.text?.trim() || "";
    });
};

// Fixed: Added generate3DAvatarFromImage
export const generate3DAvatarFromImage = async (base64Image: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: "Generate a high-fidelity, stylized 3D avatar headshot based on this face. Use cinematic lighting, neutral background, 4k resolution." }
                ]
            },
            config: { imageConfig: { aspectRatio: "1:1" } }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
        throw new Error("3D avatar generation failed.");
    });
};

export const generateVeoVideo = async (prompt: string, aspectRatio: '16:9' | '9:16', imageBytes?: string) => {
    const ai = getAI();
    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        ...(imageBytes ? { image: { imageBytes, mimeType: 'image/png' } } : {}),
        config: { numberOfVideos: 1, resolution: '720p', aspectRatio }
    });
    while (!operation.done) {
        await new Promise(r => setTimeout(r, 10000));
        operation = await ai.operations.getVideosOperation({ operation });
    }
    const link = operation.response?.generatedVideos?.[0]?.video?.uri;
    const res = await fetch(`${link}&key=${getAPIKey()}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
};

export const generateSpeech = async (text: string, voiceName: string = 'Kore') => {
    const ai = getAI();
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
        }
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

export const playPCMData = async (base64Data: string, sampleRate = 24000) => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass({sampleRate});
    if (ctx.state === 'suspended') await ctx.resume();
    
    const bytes = decodeBase64(base64Data);
    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();
    return source;
};

// Fixed: Overhauled LiveClient to include getVolume and playExternalAudio
export class LiveClient {
    private sessionPromise: Promise<any> | null = null;
    private outputAudioContext: AudioContext | null = null;
    private analyser: AnalyserNode | null = null;
    private nextStartTime = 0;
    private sources = new Set<AudioBufferSourceNode>();

    constructor(private onTranscription: (inText: string, outText: string) => void) {}

    async connect(config: any) {
        const ai = getAI();
        this.outputAudioContext = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 24000});
        this.analyser = this.outputAudioContext.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.connect(this.outputAudioContext.destination);

        this.sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-12-2025',
            callbacks: {
                onopen: () => {
                    this.startMicStream();
                },
                onmessage: async (message: LiveServerMessage) => {
                    const inText = message.serverContent?.inputTranscription?.text || '';
                    const outText = message.serverContent?.outputTranscription?.text || '';
                    if (inText || outText) this.onTranscription(inText, outText);

                    const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (base64EncodedAudioString && !config.suppressPlayback) {
                        this.playRawPCM(base64EncodedAudioString);
                    }

                    if (message.serverContent?.modelTurn?.parts[0]?.text && config.onTextOutputChunk) {
                        config.onTextOutputChunk(message.serverContent.modelTurn.parts[0].text);
                    }

                    if (message.serverContent?.interrupted) {
                        for (const source of this.sources.values()) {
                            source.stop();
                            this.sources.delete(source);
                        }
                        this.nextStartTime = 0;
                    }
                },
                onerror: (e) => console.error("Live session error", e),
                onclose: () => console.log("Live session closed")
            },
            config: {
                responseModalities: [Modality.AUDIO],
                systemInstruction: config.systemInstruction,
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName || 'Zephyr' } }
                }
            }
        });
    }

    private async startMicStream() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const inputCtx = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 16000});
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const int16 = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) {
                    int16[i] = inputData[i] * 32768;
                }
                const base64 = encodeBase64(new Uint8Array(int16.buffer));
                this.sessionPromise?.then(session => {
                    session.sendRealtimeInput({
                        media: { data: base64, mimeType: 'audio/pcm;rate=16000' }
                    });
                });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
        } catch (e) {
            console.error("Mic access failed", e);
        }
    }

    private playRawPCM(base64: string) {
        if (!this.outputAudioContext || !this.analyser) return;
        const bytes = decodeBase64(base64);
        const dataInt16 = new Int16Array(bytes.buffer);
        const buffer = this.outputAudioContext.createBuffer(1, dataInt16.length, 24000);
        const channelData = buffer.getChannelData(0);
        for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;

        const source = this.outputAudioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(this.analyser);
        
        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
        source.start(this.nextStartTime);
        this.nextStartTime += buffer.duration;
        this.sources.add(source);
        source.onended = () => this.sources.delete(source);
    }

    async playExternalAudio(blob: Blob) {
        if (!this.outputAudioContext || !this.analyser) return;
        const arrayBuffer = await blob.arrayBuffer();
        const buffer = await this.outputAudioContext.decodeAudioData(arrayBuffer);
        const source = this.outputAudioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(this.analyser);
        source.start();
        this.sources.add(source);
        source.onended = () => this.sources.delete(source);
    }

    getVolume(): number {
        if (!this.analyser) return 0;
        const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(dataArray);
        let values = 0;
        for (let i = 0; i < dataArray.length; i++) values += dataArray[i];
        return values / dataArray.length;
    }

    async disconnect() {
        if (this.sessionPromise) (await this.sessionPromise).close();
        if (this.outputAudioContext) this.outputAudioContext.close();
    }
}
