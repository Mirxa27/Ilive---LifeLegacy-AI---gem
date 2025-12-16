
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Volume2, FileAudio, Play, Loader2, Upload, StopCircle, Music, Wand2, Settings, Key, Plus, Trash, Check, Star, AlertCircle, Activity, X, BookPlus } from 'lucide-react';
import { transcribeAudio, generateSpeech, playPCMData } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService from '../services/storageService';
import { ElevenLabsVoice, UserProfileData, JournalEntry } from '../types';

declare var Toastify: any;

interface VoiceStudioProps {
    userProfile?: UserProfileData;
    onSave?: (profile: UserProfileData) => void;
}

const VoiceStudio: React.FC<VoiceStudioProps> = ({ userProfile, onSave }) => {
    const [activeTab, setActiveTab] = useState<'transcribe' | 'tts'>('transcribe');
    const [loading, setLoading] = useState(false);
    
    // ElevenLabs Config
    const [elevenKey, setElevenKey] = useState('');
    const [showSettings, setShowSettings] = useState(false);
    const [voiceProvider, setVoiceProvider] = useState<'gemini' | 'elevenlabs'>('gemini');
    
    // Voices
    const [elevenVoices, setElevenVoices] = useState<ElevenLabsVoice[]>([]);
    const [selectedVoice, setSelectedVoice] = useState('Kore'); // Default Gemini Voice
    const [selectedElevenVoiceId, setSelectedElevenVoiceId] = useState('');
    const [elevenVoiceName, setElevenVoiceName] = useState('');

    // Voice Cloning
    const [showCloneModal, setShowCloneModal] = useState(false);
    const [cloneName, setCloneName] = useState('');
    const [cloneDesc, setCloneDesc] = useState('');
    const [cloneFiles, setCloneFiles] = useState<File[]>([]);

    // Transcribe State
    const [audioFile, setAudioFile] = useState<{data: string, type: string, name: string} | null>(null);
    const [transcription, setTranscription] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isProcessingAudio, setIsProcessingAudio] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // TTS State
    const [textToSpeak, setTextToSpeak] = useState('');
    const [isPlaying, setIsPlaying] = useState(false);
    
    // Refs
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const htmlAudioRef = useRef<HTMLAudioElement | null>(null);

    // Initial Load
    useEffect(() => {
        const storedKey = StorageService.Integrations.getElevenLabsKey();
        if (storedKey) {
            setElevenKey(storedKey);
            fetchElevenVoices(storedKey);
        }
    }, []);

    // Cleanup Audio on Unmount
    useEffect(() => {
        return () => {
            stopAudio();
        };
    }, []);

    // Set voice from profile on mount
    useEffect(() => {
        if (userProfile?.voicePreference) {
            if (userProfile.voicePreference.provider === 'elevenlabs') {
                setVoiceProvider('elevenlabs');
                setSelectedElevenVoiceId(userProfile.voicePreference.voiceId);
            } else {
                setVoiceProvider('gemini');
                setSelectedVoice(userProfile.voicePreference.voiceId);
            }
        }
    }, [userProfile]);

    const stopAudio = () => {
        if (audioSourceRef.current) {
            try {
                audioSourceRef.current.stop();
                audioSourceRef.current.disconnect();
            } catch (e) { /* ignore already stopped */ }
            audioSourceRef.current = null;
        }
        if (htmlAudioRef.current) {
            htmlAudioRef.current.pause();
            htmlAudioRef.current.src = "";
            htmlAudioRef.current = null;
        }
        setIsPlaying(false);
    };

    const fetchElevenVoices = async (key: string) => {
        try {
            const voices = await ElevenLabsService.getVoices(key);
            setElevenVoices(voices);
            if (voices.length > 0 && !selectedElevenVoiceId) {
                setSelectedElevenVoiceId(voices[0].voice_id);
                setElevenVoiceName(voices[0].name);
            }
        } catch (e) {
            console.error("Failed to fetch voices", e);
        }
    };

    const handleSaveKey = () => {
        StorageService.Integrations.saveElevenLabsKey(elevenKey);
        fetchElevenVoices(elevenKey);
        setShowSettings(false);
        if (typeof Toastify !== 'undefined') Toastify({ text: "API Key Saved", style: { background: "#10b981" } }).showToast();
    };

    const drawWaveform = (buffer: AudioBuffer) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        
        ctx.scale(dpr, dpr);

        const width = rect.width;
        const height = rect.height;
        const data = buffer.getChannelData(0);
        
        ctx.clearRect(0, 0, width, height);
        
        // Gradient for waveform
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#0ea5e9'); // Brand blue
        gradient.addColorStop(1, '#6366f1'); // Indigo
        ctx.fillStyle = gradient;

        const barWidth = 3;
        const gap = 2;
        const barCount = Math.floor(width / (barWidth + gap));
        const step = Math.floor(data.length / barCount);

        for (let i = 0; i < barCount; i++) {
            let sum = 0;
            for (let j = 0; j < step; j++) {
                sum += Math.abs(data[i * step + j]);
            }
            const avg = sum / step;
            const barHeight = Math.max(4, Math.min(height, avg * height * 2.5)); 
            
            const x = i * (barWidth + gap);
            const y = (height - barHeight) / 2;

            // Rounded rect bars
            ctx.beginPath();
            ctx.roundRect(x, y, barWidth, barHeight, 2);
            ctx.fill();
        }
    };

    const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setError(null);
            setIsProcessingAudio(true);
            try {
                // Read for Gemini (Base64)
                const reader = new FileReader();
                reader.onloadend = async () => {
                    if (reader.result) {
                        setAudioFile({
                            data: reader.result as string,
                            type: file.type,
                            name: file.name
                        });
                        
                        // Decode for Visualization
                        try {
                            const arrayBuffer = await file.arrayBuffer();
                            // Create temp context for decoding
                            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                            const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
                            
                            // Small delay to ensure canvas is rendered
                            setTimeout(() => {
                                drawWaveform(audioBuffer);
                                // IMPORTANT: Close context after visualization to prevent leaks
                                audioCtx.close();
                            }, 100);
                        } catch (err) {
                            console.error("Error generating waveform", err);
                        }
                        setIsProcessingAudio(false);
                    }
                };
                reader.readAsDataURL(file);
            } catch (err) {
                setError("Failed to read audio file. Please try another file.");
                setIsProcessingAudio(false);
            }
        }
    };

    const clearAudio = () => {
        setAudioFile(null);
        setTranscription('');
        setError(null);
        if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
    };

    const handleCloneFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setCloneFiles(prev => [...prev, ...Array.from(e.target.files || [])]);
        }
    };

    const handleRemoveCloneFile = (index: number) => {
        setCloneFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleCloneVoice = async () => {
        if (!cloneName || cloneFiles.length === 0) return;
        setLoading(true);
        try {
            const result = await ElevenLabsService.cloneVoice(elevenKey, cloneName, cloneDesc, cloneFiles);
            await fetchElevenVoices(elevenKey);
            
            // Auto-select the new voice
            if (result && result.voice_id) {
                setSelectedElevenVoiceId(result.voice_id);
                setElevenVoiceName(cloneName);
            }

            setShowCloneModal(false);
            setCloneName('');
            setCloneDesc('');
            setCloneFiles([]);
            setVoiceProvider('elevenlabs');
            if (typeof Toastify !== 'undefined') Toastify({ text: "Voice Cloned Successfully!", style: { background: "#10b981" } }).showToast();
        } catch (e: any) {
             if (typeof Toastify !== 'undefined') Toastify({ text: e.message || "Cloning Failed", style: { background: "#ef4444" } }).showToast();
        } finally {
            setLoading(false);
        }
    };

    const handleTranscribe = async () => {
        if (!audioFile) return;
        setLoading(true);
        setTranscription('');
        setError(null);
        try {
            const base64 = audioFile.data.split(',')[1];
            const text = await transcribeAudio(base64, audioFile.type);
            setTranscription(text);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Transcription complete!", style: { background: "#10b981" } }).showToast();
        } catch (error: any) {
            console.error(error);
            setError("Transcription failed. The audio might be too long or unclear. Please try again.");
            if (typeof Toastify !== 'undefined') Toastify({ text: "Transcription failed.", style: { background: "#ef4444" } }).showToast();
        } finally {
            setLoading(false);
        }
    };

    const handleSaveTranscription = () => {
        if (!transcription) return;
        const entry: JournalEntry = {
            id: Date.now().toString(),
            title: `Transcription: ${audioFile?.name || 'Audio Memory'}`,
            content: transcription,
            date: new Date().toLocaleDateString(),
        };
        StorageService.Journal.add(entry);
        if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Life Journal", style: { background: "#10b981" } }).showToast();
    };

    const handleSpeak = async () => {
        if (!textToSpeak) return;
        
        // Stop current playback
        if (isPlaying) {
            stopAudio();
            return;
        }

        setLoading(true);
        setError(null);
        try {
            if (voiceProvider === 'gemini') {
                const audioData = await generateSpeech(textToSpeak, selectedVoice);
                setLoading(false);
                setIsPlaying(true);
                const source = await playPCMData(audioData);
                audioSourceRef.current = source;
                source.addEventListener('ended', () => setIsPlaying(false));
            } else {
                if (!elevenKey) {
                    setShowSettings(true);
                    throw new Error("Please configure ElevenLabs API Key");
                }
                const blob = await ElevenLabsService.textToSpeech(elevenKey, selectedElevenVoiceId, textToSpeak);
                setLoading(false);
                setIsPlaying(true);
                const audio = ElevenLabsService.playAudio(blob);
                htmlAudioRef.current = audio;
                audio.onended = () => setIsPlaying(false);
            }
        } catch (error: any) {
            console.error(error);
            setLoading(false);
            setError(error.message || "Speech generation failed.");
        }
    };

    const handleSetAsAssistant = () => {
        if (!userProfile || !onSave) return;
        
        let newPreference;
        if (voiceProvider === 'gemini') {
            newPreference = { provider: 'gemini' as const, voiceId: selectedVoice, name: selectedVoice };
        } else {
            const voice = elevenVoices.find(v => v.voice_id === selectedElevenVoiceId);
            if (!voice) return;
            newPreference = { provider: 'elevenlabs' as const, voiceId: voice.voice_id, name: voice.name };
        }

        const updatedProfile = {
            ...userProfile,
            voicePreference: newPreference
        };
        onSave(updatedProfile);
        if (typeof Toastify !== 'undefined') Toastify({ text: "Assistant Voice Updated!", style: { background: "#10b981" } }).showToast();
    };

    const isCurrentVoiceAssistant = () => {
        if (!userProfile?.voicePreference) return false;
        if (voiceProvider === 'gemini') {
            return userProfile.voicePreference.provider === 'gemini' && userProfile.voicePreference.voiceId === selectedVoice;
        } else {
            return userProfile.voicePreference.provider === 'elevenlabs' && userProfile.voicePreference.voiceId === selectedElevenVoiceId;
        }
    };

    const btnClassPrimary = "w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg shadow-slate-900/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-95";

    return (
        <div className="max-w-6xl mx-auto pb-12 relative">
             <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h2 className="text-4xl font-bold text-slate-900 font-serif flex items-center gap-3">
                        <div className="bg-brand-100 p-2 rounded-xl text-brand-600">
                            <Volume2 className="w-8 h-8" />
                        </div>
                        Voice Studio
                    </h2>
                    <p className="text-slate-500 mt-2 text-lg font-light">Transcribe memories or clone your voice for your legacy.</p>
                </div>
                
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setShowSettings(!showSettings)}
                        className={`p-3 rounded-full border transition-all ${elevenKey ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-white text-slate-400 border-slate-200 hover:text-brand-600'}`}
                        title="ElevenLabs Settings"
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                    
                    <div className="bg-slate-100 p-1.5 rounded-xl shadow-inner inline-flex relative w-full md:w-auto overflow-x-auto">
                        <button 
                            onClick={() => setActiveTab('transcribe')}
                            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all relative z-10 whitespace-nowrap ${activeTab === 'transcribe' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            Transcribe
                        </button>
                        <button 
                            onClick={() => setActiveTab('tts')}
                            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all relative z-10 whitespace-nowrap ${activeTab === 'tts' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            Generate Speech
                        </button>
                    </div>
                </div>
            </header>

            {/* Settings Panel */}
            {showSettings && (
                <div className="mb-8 bg-slate-900 text-white p-6 rounded-3xl shadow-xl animate-fade-in relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Key className="w-32 h-32 text-white" />
                    </div>
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <Wand2 className="w-5 h-5 text-purple-400" /> 
                        ElevenLabs Integration
                    </h3>
                    <p className="text-slate-400 text-sm mb-4 max-w-lg">
                        Enter your ElevenLabs API Key to unlock Voice Cloning and high-quality voices. 
                        Your key is stored locally on your device.
                    </p>
                    <div className="flex flex-col md:flex-row gap-2 max-w-md">
                        <input 
                            type="password" 
                            value={elevenKey}
                            onChange={(e) => setElevenKey(e.target.value)}
                            placeholder="xi-api-key-..."
                            className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                        />
                        <button 
                            onClick={handleSaveKey}
                            className="bg-purple-600 hover:bg-purple-700 px-6 py-2 rounded-xl font-bold transition-colors shadow-lg shadow-purple-900/50"
                        >
                            Save Key
                        </button>
                    </div>
                </div>
            )}

            {/* Error Banner */}
            {error && (
                <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 animate-fade-in">
                    <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
                    <div>
                        <h4 className="font-bold text-red-700 text-sm">Operation Failed</h4>
                        <p className="text-red-600 text-sm mt-1">{error}</p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-3xl shadow-card border border-slate-100 overflow-hidden min-h-[600px] animate-fade-in">
                {activeTab === 'transcribe' ? (
                    <div className="p-6 md:p-12">
                        <div className="flex flex-col lg:flex-row gap-12 h-full">
                            {/* Upload Section */}
                            <div className="w-full lg:w-1/3 space-y-6">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-bold uppercase tracking-wider text-slate-400">Audio Source</label>
                                    {audioFile && <span className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded font-bold">Ready</span>}
                                </div>
                                
                                <div className={`border-2 border-dashed rounded-3xl transition-all relative group bg-slate-50/50 overflow-hidden ${audioFile ? 'border-brand-300 bg-brand-50/20' : 'border-slate-200 p-10 hover:bg-slate-50 hover:border-brand-300 cursor-pointer'}`}>
                                    {audioFile ? (
                                        <div className="relative w-full h-64 bg-slate-900 flex items-center justify-center">
                                            {/* Visualizer Canvas */}
                                            <canvas ref={canvasRef} className="w-full h-full absolute inset-0 z-0 opacity-80" />
                                            
                                            <button 
                                                onClick={clearAudio}
                                                className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full z-10 transition-colors"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                            
                                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6 text-white z-10">
                                                <p className="font-bold text-lg truncate">{audioFile.name}</p>
                                                <p className="text-xs text-slate-300 mt-1 uppercase tracking-wider">Audio Loaded</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center">
                                            <input type="file" onChange={handleAudioUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept="audio/*" />
                                            <div className="flex flex-col items-center transition-transform group-hover:scale-105 duration-300">
                                                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-6 shadow-md border border-slate-100 group-hover:shadow-lg">
                                                    {isProcessingAudio ? <Activity className="w-10 h-10 text-brand-500 animate-pulse" /> : <FileAudio className="w-10 h-10 text-brand-500" />}
                                                </div>
                                                <p className="font-bold text-slate-900 text-lg">
                                                    {isProcessingAudio ? "Processing Audio..." : "Upload Audio File"}
                                                </p>
                                                <p className="text-sm text-slate-400 mt-2">MP3, WAV, M4A up to 10MB</p>
                                                <div className="mt-6 bg-white px-5 py-2.5 rounded-full text-xs font-bold text-slate-500 shadow-sm border border-slate-100 group-hover:border-brand-200 transition-colors">
                                                    Browse Files
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <button 
                                    onClick={handleTranscribe}
                                    disabled={!audioFile || loading}
                                    className={btnClassPrimary}
                                >
                                    {loading ? <Loader2 className="animate-spin w-5 h-5" /> : <Wand2 className="w-5 h-5" />}
                                    Start Transcription
                                </button>
                            </div>
                            
                            {/* Result Section */}
                            <div className="flex-1 flex flex-col">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="block text-sm font-bold uppercase tracking-wider text-slate-400">Transcription Result</label>
                                    {transcription && (
                                        <button 
                                            onClick={handleSaveTranscription}
                                            className="text-xs flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-100 transition-colors"
                                        >
                                            <BookPlus className="w-3 h-3" /> Save to Journal
                                        </button>
                                    )}
                                </div>
                                <div className={`flex-1 rounded-3xl border border-slate-200 p-10 relative min-h-[400px] transition-all ${transcription ? 'bg-white shadow-inner' : 'bg-slate-50'}`}>
                                    {loading ? (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                                            <Loader2 className="w-10 h-10 animate-spin mb-4 text-brand-500" />
                                            <p className="font-medium animate-pulse">Transcribing with Gemini...</p>
                                        </div>
                                    ) : transcription ? (
                                        <div className="prose prose-slate max-w-none text-slate-700 whitespace-pre-wrap font-serif leading-loose text-lg animate-fade-in">
                                            {transcription}
                                        </div>
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300">
                                            <Mic className="w-16 h-16 mb-4 stroke-[1.5]" />
                                            <p className="font-medium text-lg">AI is waiting to listen...</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-6 md:p-12 relative">
                         {/* Cloning Modal Overlay */}
                         {showCloneModal && (
                             <div className="absolute inset-0 bg-white/90 backdrop-blur-md z-20 flex items-center justify-center p-6 animate-fade-in rounded-3xl">
                                 <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto">
                                     <h3 className="text-2xl font-bold text-slate-900 mb-2">Clone a Voice</h3>
                                     <p className="text-slate-500 mb-6 text-sm">Upload clear audio samples of the voice you want to clone.</p>
                                     
                                     <div className="space-y-4">
                                         <div>
                                             <label className="block text-sm font-bold text-slate-700 mb-1">Voice Name</label>
                                             <input 
                                                type="text" 
                                                value={cloneName}
                                                onChange={(e) => setCloneName(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                                                placeholder="e.g. Grandma's Voice"
                                             />
                                         </div>
                                         <div>
                                             <label className="block text-sm font-bold text-slate-700 mb-1">Description</label>
                                             <input 
                                                type="text" 
                                                value={cloneDesc}
                                                onChange={(e) => setCloneDesc(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                                                placeholder="Soft, elderly, warm"
                                             />
                                         </div>
                                         <div>
                                             <label className="block text-sm font-bold text-slate-700 mb-1">Audio Samples</label>
                                             <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center cursor-pointer relative hover:bg-slate-50 hover:border-purple-300 transition-colors">
                                                <input type="file" multiple onChange={handleCloneFiles} accept="audio/*" className="absolute inset-0 opacity-0 cursor-pointer" />
                                                <Upload className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                                                <p className="text-xs text-slate-500 font-bold">
                                                    Click to add samples (MP3, WAV)
                                                </p>
                                             </div>
                                             
                                             {/* Selected Files List */}
                                             {cloneFiles.length > 0 && (
                                                 <div className="mt-3 space-y-2 max-h-32 overflow-y-auto">
                                                     {cloneFiles.map((file, idx) => (
                                                         <div key={idx} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg text-xs">
                                                             <span className="truncate max-w-[200px] text-slate-600 font-medium">{file.name}</span>
                                                             <button onClick={() => handleRemoveCloneFile(idx)} className="text-slate-400 hover:text-red-500">
                                                                 <Trash className="w-4 h-4" />
                                                             </button>
                                                         </div>
                                                     ))}
                                                 </div>
                                             )}
                                         </div>
                                         
                                         <div className="flex gap-2 pt-4">
                                             <button onClick={() => setShowCloneModal(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl border border-transparent">Cancel</button>
                                             <button 
                                                onClick={handleCloneVoice} 
                                                disabled={loading || !cloneName || cloneFiles.length === 0}
                                                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-200 disabled:opacity-50 disabled:shadow-none"
                                             >
                                                 {loading ? <Loader2 className="animate-spin w-5 h-5 mx-auto" /> : "Clone Voice"}
                                             </button>
                                         </div>
                                     </div>
                                 </div>
                             </div>
                         )}

                         <div className="flex flex-col lg:flex-row gap-12">
                            <div className="w-full lg:w-96 space-y-6 flex-shrink-0">
                                {/* Engine Selector */}
                                <div className="bg-slate-50 p-1.5 rounded-2xl flex shadow-inner">
                                    <button 
                                        onClick={() => setVoiceProvider('gemini')}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${voiceProvider === 'gemini' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        Gemini
                                    </button>
                                    <button 
                                        onClick={() => setVoiceProvider('elevenlabs')}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${voiceProvider === 'elevenlabs' ? 'bg-white shadow text-purple-600 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        ElevenLabs
                                    </button>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-4">
                                        <label className="block text-sm font-bold uppercase tracking-wider text-slate-400">Select Voice</label>
                                        {voiceProvider === 'elevenlabs' && (
                                            <button 
                                                onClick={() => {
                                                    if(!elevenKey) { setShowSettings(true); return; }
                                                    setShowCloneModal(true);
                                                }}
                                                className="text-xs flex items-center gap-1 bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg font-bold hover:bg-purple-100 transition-colors"
                                            >
                                                <Plus className="w-3 h-3" /> Clone
                                            </button>
                                        )}
                                    </div>
                                    
                                    <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                                        {voiceProvider === 'gemini' ? (
                                            ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].map(voice => (
                                                <button
                                                    key={voice}
                                                    onClick={() => setSelectedVoice(voice)}
                                                    className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-200 group ${selectedVoice === voice ? 'bg-brand-50 border-brand-500 text-brand-900 ring-1 ring-brand-500 shadow-md transform scale-[1.02]' : 'bg-white border-slate-200 text-slate-600 hover:border-brand-200 hover:shadow-sm'}`}
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shadow-sm ${selectedVoice === voice ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                                            <Music className="w-5 h-5" />
                                                        </div>
                                                        <span className="font-bold text-lg">{voice}</span>
                                                    </div>
                                                    {selectedVoice === voice && <div className="w-3 h-3 rounded-full bg-brand-500 shadow-[0_0_10px_rgba(14,165,233,0.5)]"></div>}
                                                </button>
                                            ))
                                        ) : (
                                            elevenVoices.length > 0 ? (
                                                elevenVoices.map(voice => (
                                                    <button
                                                        key={voice.voice_id}
                                                        onClick={() => { setSelectedElevenVoiceId(voice.voice_id); setElevenVoiceName(voice.name); }}
                                                        className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-200 group ${selectedElevenVoiceId === voice.voice_id ? 'bg-purple-50 border-purple-500 text-purple-900 ring-1 ring-purple-500 shadow-md transform scale-[1.02]' : 'bg-white border-slate-200 text-slate-600 hover:border-purple-200 hover:shadow-sm'}`}
                                                    >
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shadow-sm ${selectedElevenVoiceId === voice.voice_id ? 'bg-purple-500 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                                                <Volume2 className="w-5 h-5" />
                                                            </div>
                                                            <div className="text-left">
                                                                <span className="font-bold text-lg block leading-tight">{voice.name}</span>
                                                                <span className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">{voice.category}</span>
                                                            </div>
                                                        </div>
                                                        {selectedElevenVoiceId === voice.voice_id && <Check className="w-5 h-5 text-purple-500" />}
                                                    </button>
                                                ))
                                            ) : (
                                                <div className="text-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                                                    <Volume2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                                    <p className="mb-2 text-sm font-medium">No voices found.</p>
                                                    <button onClick={() => setShowSettings(true)} className="text-purple-600 font-bold hover:underline text-sm">Configure API Key</button>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                                
                                <div className="space-y-3 pt-4 border-t border-slate-100">
                                    <button 
                                        onClick={handleSpeak}
                                        disabled={!textToSpeak || loading}
                                        className={`w-full font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 text-lg hover:-translate-y-1 active:scale-95 ${isPlaying ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-200' : (voiceProvider === 'elevenlabs' ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-200' : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-200')}`}
                                    >
                                        {loading ? (
                                            <Loader2 className="animate-spin w-6 h-6" />
                                        ) : isPlaying ? (
                                            <>
                                                <StopCircle className="w-6 h-6" /> Stop Playback
                                            </>
                                        ) : (
                                            <>
                                                <Play className="w-6 h-6 fill-current" /> Generate Speech
                                            </>
                                        )}
                                    </button>
                                    
                                    <button 
                                        onClick={handleSetAsAssistant}
                                        className={`w-full font-bold py-3.5 rounded-xl border transition-all flex items-center justify-center gap-2 text-sm ${isCurrentVoiceAssistant() ? 'bg-emerald-50 text-emerald-600 border-emerald-200 shadow-sm' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
                                    >
                                        {isCurrentVoiceAssistant() ? (
                                            <>
                                                <Check className="w-4 h-4" /> Active Assistant Voice
                                            </>
                                        ) : (
                                            <>
                                                <Star className="w-4 h-4" /> Set as Assistant Voice
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col">
                                <label className="block text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Script Editor</label>
                                <textarea
                                    value={textToSpeak}
                                    onChange={(e) => setTextToSpeak(e.target.value)}
                                    className="w-full h-[500px] border border-slate-200 rounded-3xl p-8 outline-none resize-none text-xl leading-relaxed font-serif placeholder:text-slate-300 shadow-inner bg-[#FAFAFA] focus:bg-white focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all"
                                    placeholder="Enter the text you wish to preserve in voice..."
                                />
                            </div>
                         </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VoiceStudio;
