import { ElevenLabsVoice } from '../types';

const BASE_URL = 'https://api.elevenlabs.io/v1';

export const ElevenLabsService = {
  getVoices: async (apiKey: string): Promise<ElevenLabsVoice[]> => {
    try {
        const response = await fetch(`${BASE_URL}/voices`, {
          headers: { 'xi-api-key': apiKey }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail?.message || 'Failed to fetch voices. Check your API Key.');
        }
        
        const data = await response.json();
        return data.voices;
    } catch (e: any) {
        throw new Error(e.message || "ElevenLabs Connection Error");
    }
  },

  textToSpeech: async (apiKey: string, voiceId: string, text: string): Promise<Blob> => {
    try {
        const response = await fetch(`${BASE_URL}/text-to-speech/${voiceId}`, {
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            model_id: 'eleven_monolingual_v1',
            voice_settings: { stability: 0.5, similarity_boost: 0.75 }
          }),
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail?.message || 'TTS Generation Failed');
        }
        return await response.blob();
    } catch (e: any) {
        throw new Error(e.message || "Speech Generation Error");
    }
  },

  cloneVoice: async (apiKey: string, name: string, description: string, files: File[]): Promise<any> => {
    try {
        const formData = new FormData();
        formData.append('name', name);
        if(description) formData.append('description', description);
        
        // Append files. API expects 'files' key for multiple files
        files.forEach(file => {
            formData.append('files', file);
        });

        const response = await fetch(`${BASE_URL}/voices/add`, {
          method: 'POST',
          headers: { 'xi-api-key': apiKey },
          body: formData
        });
        
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.detail?.message || 'Voice cloning failed');
        }
        return await response.json();
    } catch (e: any) {
        throw new Error(e.message || "Cloning Service Error");
    }
  },

  // Helper to play the blob returned by ElevenLabs
  playAudio: (audioBlob: Blob): HTMLAudioElement => {
      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      audio.play();
      return audio;
  }
};