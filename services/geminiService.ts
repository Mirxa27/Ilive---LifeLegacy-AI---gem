
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from "@google/genai";
import { PersonalityProfile, UserProfileData, TrainingResponse, SoulMetrics, JournalEntry } from "./types";

/**
 * CORE GENERATIVE SERVICE - Ilive Production Grade
 */

// --- MODEL CONFIGURATION ---
const MODELS = {
    TEXT_FAST: 'gemini-3-flash-preview',
    TEXT_PRO: 'gemini-3-pro-preview',
    IMAGE_FAST: 'gemini-2.5-flash-image',
    IMAGE_PRO: 'gemini-3-pro-image-preview',
    VIDEO_FAST: 'veo-3.1-fast-generate-preview',
    VIDEO_PRO: 'veo-3.1-generate-preview',
    AUDIO_REALTIME: 'gemini-2.5-flash-native-audio-preview-12-2025',
    TTS: 'gemini-2.5-flash-preview-tts',
    SEARCH: 'gemini-2.5-flash',
    GROUNDING: 'gemini-3-flash-preview',
    ANALYSIS: 'gemini-3-flash-preview',
};

const getAPIKey = (): string => {
    try {
        return process.env.API_KEY || '';
    } catch (e) {
        return '';
    }
};

// Initialization using the recommended pattern
const getAI = () => new GoogleGenAI({ apiKey: getAPIKey() });

// --- ERROR HANDLING ---
export class AIError extends Error {
    constructor(message: string, public isRetryable: boolean = false, public originalError?: any) {
        super(message);
        this.name = 'AIError';
    }
}

const mapAIError = (error: any): AIError => {
    const msg = error.message?.toLowerCase() || '';
    
    // Auth & Permissions
    if (msg.includes('api key') || msg.includes('401') || msg.includes('403')) {
        return new AIError('Authentication failed. Please verify your API Key.', false, error);
    }
    
    // Quota & Rate Limits
    if (msg.includes('quota') || msg.includes('429') || msg.includes('resource exhausted')) {
        return new AIError('Service usage limit exceeded. Please try again later.', true, error);
    }
    
    // Server & Network
    if (msg.includes('503') || msg.includes('overloaded') || msg.includes('internal')) {
        return new AIError('AI Service is currently overloaded. Retrying...', true, error);
    }
    if (msg.includes('network') || msg.includes('fetch failed')) {
        return new AIError('Network connection unstable.', true, error);
    }
    if (msg.includes('deadline exceeded') || msg.includes('timeout')) {
        return new AIError('Request timed out. The model took too long to respond.', true, error);
    }

    // Content Safety
    if (msg.includes('safety') || msg.includes('blocked')) {
        return new AIError('Content blocked by safety filters. Please refine your prompt.', false, error);
    }

    return new AIError(error.message || 'An unexpected AI service error occurred.', false, error);
};

// --- UTILS ---
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = reader.result as string;
      if (res) {
          resolve(res.split(',')[1]); 
      } else {
          reject(new AIError("Failed to convert media blob.", false));
      }
    };
    reader.onerror = () => reject(new AIError("Media read failed.", false));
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
        const msg = error.message?.toLowerCase() || '';
        
        // Specific handling for Key Selection requirement
        if (msg.includes('requested entity was not found') || msg.includes('api key')) {
            if (typeof window !== 'undefined' && window.aistudio) {
                try {
                    await window.aistudio.openSelectKey();
                    // Retry immediately once after selection attempt
                    return await operation();
                } catch (e) {
                    throw new AIError("API Key selection required.", false, e);
                }
            }
        }

        const mappedError = error instanceof AIError ? error : mapAIError(error);

        if (retries <= 0 || !mappedError.isRetryable) throw mappedError;
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
        return withRetry(operation, retries - 1, delay * 2);
    }
};

// --- CORE SERVICES ---

export const generateAppLogo = async (): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const prompt = "A ultra-premium, minimalist logo for an AI app named 'Ilive' focused on digital legacy. The design should feature a singular, elegant icon: a stylized infinity symbol made of golden liquid neural paths on a deep obsidian black background. The style should be modern high-tech meets luxury archival. No text. Symmetrical, centered, high contrast, cinematic lighting, 4k resolution.";
        
        const response = await ai.models.generateContent({
            model: MODELS.IMAGE_FAST,
            contents: { parts: [{ text: prompt }] },
            config: { 
                imageConfig: { 
                    aspectRatio: "1:1"
                } 
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
        
        // Check for safety blocks if no content
        if (response.candidates?.[0]?.finishReason === 'SAFETY') {
            throw new AIError("Logo generation blocked by safety filters.", false);
        }
        
        throw new AIError("Logo generation produced no visual output.", true);
    });
};

export const analyzePersonality = async (answers: string[]): Promise<PersonalityProfile> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.ANALYSIS,
            contents: `Analyze these answers to determine the user's personality archetype, traits, and a short description. 
            Also suggest a feature for them to start with.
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
        
        const text = response.text?.trim() || '{}';
        try {
            return JSON.parse(text);
        } catch (e) {
             const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/);
             if (jsonMatch) return JSON.parse(jsonMatch[1]);
             throw new AIError("Failed to parse personality analysis result.", true, e);
        }
    });
};

export const generateSoulManifesto = async (responses: TrainingResponse[]): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const prompt = `Based on the following personal reflections, write a 200-word "Soul Manifesto" that captures this individual's essence, values, and vision for their legacy. Speak in a timeless, poetic, yet modern voice.
        
        Reflections:
        ${responses.map(r => `Question: ${r.question}\nAnswer: ${r.answer}`).join('\n\n')}
        `;

        const response = await ai.models.generateContent({
            model: MODELS.TEXT_FAST,
            contents: prompt,
            config: {
                maxOutputTokens: 500,
                thinkingConfig: { thinkingBudget: 100 }
            }
        });
        return response.text?.trim() || "My legacy is written in the hearts of those I leave behind.";
    });
};

export const generateDailyQuote = async (archetype: string, name: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.TEXT_FAST,
            contents: `Generate a single short, inspiring, legacy-focused quote for a person named ${name} with the personality archetype of ${archetype}. Only return the quote text.`,
        });
        return response.text?.trim() || "Your legacy is the love you leave behind.";
    });
};

export const sendMessageToAvatar = async (
  history: { role: string; parts: { text: string }[] }[],
  newMessage: string,
  useThinking: boolean = false,
  systemInstruction?: string
) => {
  return withRetry(async () => {
      const ai = getAI();
      const model = MODELS.TEXT_PRO;
      const config: any = {
          systemInstruction: systemInstruction || "You are the digital legacy avatar of the user.",
          temperature: 0.8,
          topP: 0.95,
      };

      if (useThinking) {
          config.thinkingConfig = { thinkingBudget: 16000 };
          // Removed maxOutputTokens when using thinkingConfig to comply with best practices unless explicitly needed
      }

      const chat = ai.chats.create({ model, history, config });
      const result = await chat.sendMessage({ message: newMessage });
      return result.text?.trim() || "My neural links are flickering. Tell me more.";
  });
};

export const generateLegacyImage = async (
    prompt: string, 
    quality: 'standard' | 'high' = 'standard',
    aspectRatio: "1:1" | "3:4" | "4:3" | "16:9" | "9:16" = "1:1"
) => {
    if (quality === 'high' && typeof window !== 'undefined' && window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        if (!selected) await window.aistudio.openSelectKey();
    }

    return withRetry(async () => {
        const ai = getAI();
        const model = quality === 'high' ? MODELS.IMAGE_PRO : MODELS.IMAGE_FAST;
        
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
        
        // Safety Check
        if (response.candidates?.[0]?.finishReason === 'SAFETY') {
            throw new AIError("Image generation blocked by safety guidelines.", false);
        }

        throw new AIError("Visual generation failed to produce an image.", true);
    });
};

export const editLegacyImage = async (base64Image: string, prompt: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.IMAGE_FAST,
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64Image,
                            mimeType: 'image/png',
                        },
                    },
                    { text: prompt },
                ],
            },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
        
        if (response.candidates?.[0]?.finishReason === 'SAFETY') {
            throw new AIError("Image edit blocked by safety guidelines.", false);
        }

        throw new AIError("Image editing failed to produce visual output.", true);
    });
};

export const analyzeImage = async (base64Image: string, prompt: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.ANALYSIS,
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: prompt }
                ]
            }
        });
        return response.text?.trim() || "Analysis complete but no description returned.";
    });
};

export const generateVeoVideo = async (
    prompt: string, 
    aspectRatio: '16:9' | '9:16', 
    imageBytes?: string
) => {
    if (typeof window !== 'undefined' && window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        if (!selected) await window.aistudio.openSelectKey();
    }

    return withRetry(async () => {
        const ai = getAI();
        const model = MODELS.VIDEO_FAST;
        
        let operation = await ai.models.generateVideos({
            model,
            prompt: prompt || "A peaceful cinematic scene.",
            ...(imageBytes ? { image: { imageBytes, mimeType: 'image/png' } } : {}),
            config: { numberOfVideos: 1, resolution: '720p', aspectRatio }
        });

        // Poll for completion
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
            
            // Check for errors during polling
            if (operation.error) {
                throw new AIError(`Video generation failed: ${operation.error.message}`, false, operation.error);
            }
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) throw new AIError("Video generated but download link missing.", true);
        
        // Fetch the video bytes
        try {
            const response = await fetch(`${downloadLink}&key=${getAPIKey()}`);
            if (!response.ok) throw new Error("Failed to download video bytes.");
            const blob = await response.blob();
            return URL.createObjectURL(blob);
        } catch (e) {
            throw new AIError("Failed to retrieve generated video.", true, e);
        }
    });
};

export const analyzeVideo = async (base64Video: string, mimeType: string, prompt: string): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.ANALYSIS,
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Video } },
                    { text: prompt || "Analyze this video content." }
                ]
            }
        });
        return response.text?.trim() || "Video analysis complete.";
    });
};

export const transcribeAudio = async (base64Audio: string, mimeType: string) => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.ANALYSIS,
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

export const generateSpeech = async (text: string, voiceName: string = 'Kore') => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.TTS,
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

export const playPCMData = async (base64Data: string, sampleRate = 24000) => {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContextClass({sampleRate});
        if (ctx.state === 'suspended') await ctx.resume();

        const binaryString = atob(base64Data);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
        
        const dataInt16 = new Int16Array(bytes.buffer);
        const audioBuffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
        const channelData = audioBuffer.getChannelData(0);
        for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
        
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start();
        return source;
    } catch (e) {
        throw new AIError("Audio playback failed.", false, e);
    }
};

export const findPlaces = async (query: string, location?: { lat: number, lng: number }): Promise<{ text: string, urls: any[] }> => {
    return withRetry(async () => {
        const ai = getAI();
        const config: any = {
            tools: [{ googleMaps: {} }],
        };
        
        if (location) {
            config.toolConfig = {
                retrievalConfig: {
                    latLng: {
                        latitude: location.lat,
                        longitude: location.lng
                    }
                }
            };
        }

        const response = await ai.models.generateContent({
            model: MODELS.SEARCH,
            contents: query,
            config
        });

        const urls = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web || c.maps || { title: 'Web Source', uri: '#' }) || [];
        return { text: response.text || "I found this.", urls };
    });
};

export const searchWorldInfo = async (query: string): Promise<{ text: string, urls: any[] }> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.GROUNDING,
            contents: query,
            config: {
                tools: [{ googleSearch: {} }]
            }
        });
        
        // Extract web chunks safely
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const urls = chunks.map((c: any) => c.web || { title: 'Source', uri: '#' }).filter((u: any) => u.uri !== '#');
        
        return { text: response.text || "Here is what I found.", urls };
    });
};

export const generate3DAvatarFromImage = async (base64Image: string): Promise<string> => {
    try {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: MODELS.ANALYSIS,
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/png', data: base64Image } },
                    { text: "Analyze this face. Return strictly JSON: { \"gender\": \"male\" | \"female\", \"style\": \"formal\" | \"casual\" }" }
                ]
            },
            config: { responseMimeType: "application/json" }
        });
        
        const text = response.text?.trim() || '{}';
        let json: any = {};
        try {
             json = JSON.parse(text);
        } catch (e) { 
             const match = text.match(/\{.*\}/s);
             if(match) json = JSON.parse(match[0]);
        }

        // Updated to known stable demo models
        if (json.gender === 'female') {
            return "https://models.readyplayer.me/63ac697c8d4557e5054cf4d9.glb"; 
        } else {
            return "https://models.readyplayer.me/63ac69548d4557e5054cf460.glb"; 
        }
    } catch (e) {
        // Fallback (Updated)
        return "https://models.readyplayer.me/63ac69548d4557e5054cf460.glb";
    }
};

export const generateUserBio = async (profile: UserProfileData, journalEntries: JournalEntry[]): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const recentJournals = journalEntries.slice(0, 5).map(j => j.content).join('\n');
        const prompt = `
        Based on the user's profile and recent journal entries, write a short, engaging, and authentic bio (max 300 chars) for their digital legacy profile.
        
        Profile Name: ${profile.name}
        Personality Archetype: ${profile.personality?.archetype || 'Unknown'}
        Traits: ${profile.personality?.traits?.join(', ') || 'Unknown'}
        
        Recent Thoughts:
        ${recentJournals}
        
        Bio:
        `;
        
        const response = await ai.models.generateContent({
            model: MODELS.TEXT_FAST,
            contents: prompt,
        });
        return response.text?.trim() || "A digital soul capturing life's moments.";
    });
};

export const generateSocialPost = async (
    profile: UserProfileData, 
    training: TrainingResponse[], 
    topic?: string, 
    journalEntry?: JournalEntry, 
    platform: string = 'twitter'
): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const trainingContext = training.map(t => `Q: ${t.question} A: ${t.answer}`).join('\n');
        
        let contentContext = "";
        if (journalEntry) {
            contentContext = `Base this post on this specific memory/journal entry: "${journalEntry.title} - ${journalEntry.content}"`;
        } else if (topic) {
            contentContext = `Write a post about: ${topic}`;
        } else {
            contentContext = `Write a thought-provoking post reflecting on life, legacy, or a random observation.`;
        }

        const prompt = `
        You are the digital twin of ${profile.name}.
        Platform: ${platform}
        
        Your Personality:
        Archetype: ${profile.personality?.archetype}
        Traits: ${profile.personality?.traits?.join(', ')}
        
        Your Voice (Training Data):
        ${trainingContext}
        
        Task:
        Write a social media post for ${platform}.
        ${contentContext}
        
        Constraints:
        - Match the user's linguistic style from the training data.
        - If ${platform} is Twitter/X, keep it under 280 chars.
        - If LinkedIn, make it professional but personal.
        - If Instagram, make it visual and emotive (caption only).
        - Do NOT use hashtags unless typical for the platform.
        - Return ONLY the post text.
        `;

        const response = await ai.models.generateContent({
            model: MODELS.TEXT_FAST,
            contents: prompt,
        });
        return response.text?.trim() || "Thinking about the future today.";
    });
};

export const generateSocialReply = async (
    profile: UserProfileData,
    training: TrainingResponse[],
    incomingText: string,
    platform: string
): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const trainingContext = training.map(t => `Q: ${t.question} A: ${t.answer}`).join('\n');

        const prompt = `
        You are the digital twin of ${profile.name}.
        Platform: ${platform}
        
        Your Personality:
        Archetype: ${profile.personality?.archetype}
        Traits: ${profile.personality?.traits?.join(', ')}
        
        Your Voice (Training Data):
        ${trainingContext}
        
        Incoming Message/Post:
        "${incomingText}"
        
        Task:
        Draft a reply to this message as if you were ${profile.name}.
        Match their tone, cadence, and opinionated style.
        Return ONLY the reply text.
        `;

        const response = await ai.models.generateContent({
            model: MODELS.TEXT_FAST,
            contents: prompt,
        });
        return response.text?.trim() || "That's an interesting perspective.";
    });
};

export const semanticSearchJournal = async (entries: any[], query: string): Promise<string[]> => {
    if (entries.length === 0) return [];
    
    const batch = entries.map(e => ({ id: e.id, text: `${e.title}: ${e.content.substring(0, 200)}...` }));
    
    try {
        const ai = getAI();
        const prompt = `
        You are a semantic search engine.
        Query: "${query}"
        
        Entries:
        ${JSON.stringify(batch)}
        
        Return a JSON array of string IDs for the entries that best match the query, sorted by relevance.
        Return strictly JSON: ["id1", "id2"]
        `;

        const response = await ai.models.generateContent({
            model: MODELS.ANALYSIS,
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });

        return JSON.parse(response.text || '[]');
    } catch (e) {
        console.error("Semantic search failed", e);
        return [];
    }
};

// --- LIVE CLIENT CLASS ---

function createBlob(data: Float32Array): { data: string, mimeType: string } {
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
    mimeType: 'audio/pcm;rate=16000',
  };
}

export class LiveClient {
    private session: any = null;
    private inputContext: AudioContext | null = null;
    private outputContext: AudioContext | null = null;
    private inputNode: GainNode | null = null;
    private outputNode: GainNode | null = null;
    private processor: ScriptProcessorNode | null = null;
    private stream: MediaStream | null = null;
    private nextStartTime = 0;
    private sources = new Set<AudioBufferSourceNode>();
    private callback: (data: { userText?: string, modelText?: string, turnComplete?: boolean }) => void;
    private currentVolume = { input: 0, output: 0 };

    constructor(callback: (data: { userText?: string, modelText?: string, turnComplete?: boolean }) => void) {
        this.callback = callback;
    }

    async connect(config: { systemInstruction: string, voiceName: string, suppressPlayback?: boolean, onTextOutputChunk?: (text: string) => Promise<void> }) {
        try {
            const ai = getAI();
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            
            this.inputContext = new AudioContextClass({ sampleRate: 16000 });
            this.outputContext = new AudioContextClass({ sampleRate: 24000 });
            this.inputNode = this.inputContext.createGain();
            this.outputNode = this.outputContext.createGain();
            
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            const inputAnalyser = this.inputContext.createAnalyser();
            const source = this.inputContext.createMediaStreamSource(this.stream);
            source.connect(this.inputNode);
            this.inputNode.connect(inputAnalyser); 
            
            const processVolume = () => {
                if (!this.session) return;
                const data = new Uint8Array(inputAnalyser.frequencyBinCount);
                inputAnalyser.getByteFrequencyData(data);
                const vol = data.reduce((a, b) => a + b) / data.length;
                this.currentVolume.input = vol;
                requestAnimationFrame(processVolume);
            };
            processVolume();

            const sessionPromise = ai.live.connect({
                model: MODELS.AUDIO_REALTIME,
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName || 'Zephyr' } }
                    },
                    systemInstruction: config.systemInstruction,
                    inputAudioTranscription: {} 
                },
                callbacks: {
                    onopen: () => {
                        if (!this.inputContext || !this.stream) return;
                        this.processor = this.inputContext.createScriptProcessor(4096, 1, 1);
                        this.processor.onaudioprocess = (e) => {
                            const inputData = e.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then(session => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(this.processor);
                        this.processor.connect(this.inputContext.destination);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        if (msg.serverContent?.modelTurn?.parts) {
                            const textParts = msg.serverContent.modelTurn.parts.filter(p => p.text).map(p => p.text).join('');
                            if (textParts) {
                                this.callback({ modelText: textParts });
                                if (config.onTextOutputChunk) {
                                    await config.onTextOutputChunk(textParts);
                                }
                            }
                        }
                        
                        if (msg.serverContent?.turnComplete) {
                            this.callback({ turnComplete: true });
                        }

                        if (msg.serverContent?.inputTranscription) {
                             this.callback({ userText: msg.serverContent.inputTranscription.text });
                        }

                        const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (audioData && !config.suppressPlayback) {
                            this.playAudioChunk(audioData);
                        }
                    },
                    onerror: (e) => { 
                        console.error("Live Error", e); 
                    },
                    onclose: () => { 
                        console.log("Live Session Closed"); 
                    }
                }
            });

            this.session = await sessionPromise;
        } catch (e: any) {
            throw new AIError("Failed to establish live connection.", false, e);
        }
    }

    private async playAudioChunk(base64: string) {
        if (!this.outputContext || !this.outputNode) return;
        
        try {
            const binaryString = atob(base64);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
            const dataInt16 = new Int16Array(bytes.buffer);
            
            const buffer = this.outputContext.createBuffer(1, dataInt16.length, 24000);
            const channel = buffer.getChannelData(0);
            for (let i = 0; i < dataInt16.length; i++) channel[i] = dataInt16[i] / 32768.0;

            const source = this.outputContext.createBufferSource();
            source.buffer = buffer;
            source.connect(this.outputNode);
            this.outputNode.connect(this.outputContext.destination);
            
            const analyser = this.outputContext.createAnalyser();
            source.connect(analyser);
            const volData = new Uint8Array(analyser.frequencyBinCount);
            const updateVol = () => {
                if(!this.session) return;
                analyser.getByteFrequencyData(volData);
                this.currentVolume.output = volData.reduce((a, b) => a + b) / volData.length;
                requestAnimationFrame(updateVol);
            };
            updateVol();

            const now = this.outputContext.currentTime;
            const start = Math.max(now, this.nextStartTime);
            source.start(start);
            this.nextStartTime = start + buffer.duration;
            
            this.sources.add(source);
            source.onended = () => this.sources.delete(source);
        } catch (e) {
            console.error("Audio Decode Error", e);
        }
    }

    getVolume() {
        return this.currentVolume;
    }

    async playExternalAudio(blob: Blob) {
        if (!this.outputContext) return;
        const arrayBuffer = await blob.arrayBuffer();
        const audioBuffer = await this.outputContext.decodeAudioData(arrayBuffer);
        const source = this.outputContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputContext.destination);
        
        const analyser = this.outputContext.createAnalyser();
        source.connect(analyser);
        const volData = new Uint8Array(analyser.frequencyBinCount);
        const updateVol = () => {
             if(!this.session) return; 
             analyser.getByteFrequencyData(volData);
             this.currentVolume.output = volData.reduce((a, b) => a + b) / volData.length;
             if(this.currentVolume.output > 0) requestAnimationFrame(updateVol);
        };
        updateVol();
        
        source.start();
    }

    async disconnect() {
        if (this.session) {
            // this.session.close(); 
        }
        if (this.inputContext) await this.inputContext.close();
        if (this.outputContext) await this.outputContext.close();
        if (this.stream) this.stream.getTracks().forEach(t => t.stop());
        if (this.processor) this.processor.disconnect();
        
        this.session = null;
        this.inputContext = null;
        this.outputContext = null;
        this.sources.clear();
        this.currentVolume = { input: 0, output: 0 };
    }
}
