
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from "@google/genai";
import { PersonalityProfile, UserProfileData, TrainingResponse, SoulMetrics } from "./types";

/**
 * CORE GENERATIVE SERVICE - Ilive Production Grade
 */

const getAPIKey = (): string => {
    try {
        return process.env.API_KEY || '';
    } catch (e) {
        return '';
    }
};

// Initialization using the recommended pattern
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
        const msg = error.message?.toLowerCase() || '';
        
        // Specific handling for Key Selection requirement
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

// --- CORE SERVICES ---

export const generateAppLogo = async (): Promise<string> => {
    return withRetry(async () => {
        const ai = getAI();
        const prompt = "A ultra-premium, minimalist logo for an AI app named 'Ilive' focused on digital legacy. The design should feature a singular, elegant icon: a stylized infinity symbol made of golden liquid neural paths on a deep obsidian black background. The style should be modern high-tech meets luxury archival. No text. Symmetrical, centered, high contrast, cinematic lighting, 4k resolution.";
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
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
        throw new Error("Logo generation cycle failed.");
    });
};

export const analyzePersonality = async (answers: string[]): Promise<PersonalityProfile> => {
    return withRetry(async () => {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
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
             throw new Error("Failed to parse personality profile");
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
            model: "gemini-3-flash-preview",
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
            model: "gemini-3-flash-preview",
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
      const model = "gemini-3-pro-preview";
      const config: any = {
          systemInstruction: systemInstruction || "You are the digital legacy avatar of the user.",
          temperature: 0.8,
          topP: 0.95,
      };

      if (useThinking) {
          config.thinkingConfig = { thinkingBudget: 16000 };
          config.maxOutputTokens = 20000; 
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
    throw new Error("Visual generation halted.");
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

    const ai = getAI();
    const model = 'veo-3.1-fast-generate-preview';
    
    let operation = await ai.models.generateVideos({
        model,
        prompt: prompt || "A peaceful cinematic scene.",
        ...(imageBytes ? { image: { imageBytes, mimeType: 'image/png' } } : {}),
        config: { numberOfVideos: 1, resolution: '720p', aspectRatio }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Motion artifact not generated.");
    
    const response = await fetch(`${downloadLink}&key=${getAPIKey()}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
};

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

export const playPCMData = async (base64Data: string, sampleRate = 24000) => {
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
};
