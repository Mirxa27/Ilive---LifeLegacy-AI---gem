import { supabase } from './supabaseClient';

const EDGE_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/gemini-proxy`;

interface GeminiRequestOptions {
  model: string;
  action: string;
  data: any;
}

async function callGeminiProxy(options: GeminiRequestOptions) {
  const { data: session } = await supabase.auth.getSession();

  if (!session?.session?.access_token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(EDGE_FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${session.session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: options.action,
      model: options.model,
      data: options.data,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'API call failed');
  }

  return await response.json();
}

export const geminiService = {
  async sendMessageToAvatar(
    userMessage: string,
    systemInstruction: string,
    conversationHistory: Array<{ role: string; content: string }>
  ) {
    const contents = [
      ...conversationHistory.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      })),
      {
        role: 'user',
        parts: [{ text: userMessage }],
      },
    ];

    const response = await callGeminiProxy({
      model: 'gemini-2.5-flash',
      action: 'generateContent',
      data: {
        contents,
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        generationConfig: {
          temperature: 1,
          maxOutputTokens: 1024,
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.text || '';
  },

  async generateDailyQuote(userPersonality: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.5-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Based on this personality: ${userPersonality}, generate an inspiring, personalized daily quote about legacy, memories, and life impact. Just the quote, no attribution.`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 1,
          maxOutputTokens: 200,
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.text || '';
  },

  async analyzePersonality(answers: string[]) {
    const prompt = `Analyze these personality quiz answers and return a JSON object with:
    {
      "archetype": "string (e.g., 'The Storyteller', 'The Creator')",
      "strengths": ["array of 3 strengths"],
      "values": ["array of 3 core values"],
      "legacyFocus": "string (what should they focus on for legacy)"
    }

    Answers: ${answers.join(', ')}

    Return ONLY valid JSON.`;

    const response = await callGeminiProxy({
      model: 'gemini-2.5-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 1,
          maxOutputTokens: 500,
        },
      },
    });

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    } catch {
      return {};
    }
  },

  async analyzeImage(imageBase64: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.0-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'image/png',
                  data: imageBase64,
                },
              },
              {
                text: 'Analyze this image. Describe what you see, the mood, the story it tells, and suggestions for legacy documentation.',
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 1,
          maxOutputTokens: 1024,
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.text || '';
  },

  async transcribeAudio(audioBase64: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.5-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'audio/wav',
                  data: audioBase64,
                },
              },
              {
                text: 'Transcribe this audio to text. Correct any obvious errors but preserve the speaker\'s style and tone.',
              },
            ],
          },
        ],
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.text || '';
  },

  async generateImageFromPrompt(prompt: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.0-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Generate an image based on this description: ${prompt}`,
              },
            ],
          },
        ],
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0] || null;
  },

  async editImage(imageBase64: string, editPrompt: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.0-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'image/png',
                  data: imageBase64,
                },
              },
              {
                text: `Edit this image based on this request: ${editPrompt}`,
              },
            ],
          },
        ],
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0] || null;
  },

  async generateVideo(prompt: string, duration: number = 6) {
    const response = await callGeminiProxy({
      model: 'gemini-2.0-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Generate a video (${duration}s) based on: ${prompt}`,
              },
            ],
          },
        ],
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0] || null;
  },

  async searchWorldInfo(query: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.5-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Search for information about: ${query}. Provide a comprehensive answer with sources if available.`,
              },
            ],
          },
        ],
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.text || '';
  },

  async findPlaces(location: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.5-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Find interesting places and locations near: ${location}. Return results as a JSON array of {name, description, coordinates}.`,
              },
            ],
          },
        ],
      },
    });

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      return jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      return [];
    }
  },

  async generate3DAvatarFromImage(imageBase64: string) {
    const response = await callGeminiProxy({
      model: 'gemini-2.0-flash',
      action: 'generateContent',
      data: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'image/png',
                  data: imageBase64,
                },
              },
              {
                text: 'Analyze this face image and generate a 3D avatar description in JSON format with: {facialFeatures: {}, skinTone: string, expression: string}',
              },
            ],
          },
        ],
      },
    });

    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    } catch {
      return {};
    }
  },
};
