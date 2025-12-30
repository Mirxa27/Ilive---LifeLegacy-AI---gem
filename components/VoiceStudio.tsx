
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
    const [cloningLoading, setCloningLoading] = useState(false);
    
    // Engine Config
    const [elevenKey, setElevenKey] = useState('');
    const [showSettings, setShowSettings] = useState(false);
    const [voiceProvider, setVoiceProvider] = useState<'gemini' | 'elevenlabs'>('gemini');
    
    // Voices
    const [elevenVoices, setElevenVoices] = useState<ElevenLabsVoice[]>([]);
    const [selectedVoice, setSelectedVoice] = useState('Kore'); 
    const [selectedElevenVoiceId, setSelectedElevenVoiceId] = useState('');
    const [elevenVoiceName, setElevenVoiceName] = useState('');

    // Voice Cloning
    const [showCloneModal, setShowCloneModal] = useState(false);
    const [cloneName, setCloneName] = useState('');
    const [cloneDesc, setCloneDesc] = useState('');
    const [cloneFiles, setCloneFiles] = useState<File[]>([]);
    const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);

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
    const fileInputRef = useRef<HTMLInputElement>(null);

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
            if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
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
        if (typeof Toastify !== 'undefined') Toastify({ text: "Service Key Saved", style: { background: "#10b981" } }).showToast();
    };

    const playPreview = (e: React.MouseEvent, url: string) => {
        e.stopPropagation();
        if (!url) return;
        const audio = new Audio(url);
        audio.play();
    };

    const playFilePreview = (file: File) => {
        if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
        const url = URL.createObjectURL(file);
        setUploadPreviewUrl(url);
        const audio = new Audio(url);
        audio.play();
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
        
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#B4941F'); 
        gradient.addColorStop(1, '#A18420'); 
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
                const reader = new FileReader();
                reader.onloadend = async () => {
                    if (reader.result) {
                        setAudioFile({
                            data: reader.result as string,
                            type: file.type,
                            name: file.name
                        });
                        
                        try {
                            const arrayBuffer = await file.arrayBuffer();
                            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                            const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
                            
                            setTimeout(() => {
                                drawWaveform(audioBuffer);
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
            const newFiles: File[] = Array.from(e.target.files || []);
            const validFiles = newFiles.filter(f => {
                const isAudio = f.type.startsWith('audio/') || 
                                f.name.endsWith('.mp3') || 
                                f.name.endsWith('.wav') || 
                                f.name.endsWith('.m4a') ||
                                f.name.endsWith('.ogg');
                const isSizeOk = f.size < 10 * 1024 * 1024; // 10MB
                return isAudio && isSizeOk;
            });
            
            if (validFiles.length < newFiles.length) {
                if (typeof Toastify !== 'undefined') Toastify({ text: "Some files skipped (Must be audio < 10MB)", style: { background: "#f59e0b" } }).showToast();
            }
            
            if (validFiles.length > 0) {
                setCloneFiles(prev => [...prev, ...validFiles]);
            }
        }
    };

    const handleRemoveCloneFile = (index: number) => {
        setCloneFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleCloseCloneModal = () => {
        setShowCloneModal(false);
        setCloneName('');
        setCloneDesc('');
        setCloneFiles([]);
    };

    const handleCloneVoice = async () => {
        if (!cloneName || cloneFiles.length === 0) return;
        setCloningLoading(true);
        try {
            const result = await ElevenLabsService.cloneVoice(elevenKey, cloneName, cloneDesc, cloneFiles);
            await fetchElevenVoices(elevenKey);
            
            if (result && result.voice_id) {
                setSelectedElevenVoiceId(result.voice_id);
                setElevenVoiceName(cloneName);
                setVoiceProvider('elevenlabs');
            }

            handleCloseCloneModal();
            if (typeof Toastify !== 'undefined') Toastify({ text: "Voice Synced Successfully!", style: { background: "#10b981" } }).showToast();
        } catch (e: any) {
             if (typeof Toastify !== 'undefined') Toastify({ text: e.message || "Syncing Failed", style: { background: "#ef4444" } }).showToast();
        } finally {
            setCloningLoading(false);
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
            media: audioFile ? {
                type: 'audio',
                source: audioFile.data,
                mimeType: audioFile.type
            } : undefined
        };
        StorageService.Journal.add(entry);
        if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Journal", style: { background: "#10b981" } }).showToast();
    };

    const handleSpeak = async () => {
        if (!textToSpeak) return;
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
                    throw new Error("Please configure the Advanced Voice key");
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
        if (typeof Toastify !== 'undefined') Toastify({ text: "Active Voice Updated!", style: { background: "#10b981" } }).showToast();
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

            {showSettings && (
                <div className="mb-8 bg-slate-900 text-white p-6 rounded-3xl shadow-xl animate-fade-in relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Key className="w-32 h-32 text-white" />
                    </div>
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <Wand2 className="w-5 h-5 text-purple-400" /> 
                        Advanced Voice Integration
                    </h3>
                    <p className="text-slate-400 text-sm mb-4 max-w-lg">
                        Enter your service key to unlock high-fidelity voice cloning and playback. 
                        Your key is stored locally on your device.
                    </p>
                    <div className="flex flex-col md:flex-row gap-2 max-w-md">
                        <input 
                            type="password" 
                            value={elevenKey}
                            onChange={(e) => setElevenKey(e.target.value)}
                            placeholder="Service Key..."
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
                            <div className="w-full lg:w-1/3 space-y-6">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-bold uppercase tracking-wider text-slate-400">Audio Source</label>
                                    {audioFile && <span className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded font-bold">Ready</span>}
                                </div>
                                
                                <div className={`border-2 border-dashed rounded-3xl transition-all relative group bg-slate-50/50 overflow-hidden ${audioFile ? 'border-brand-300 bg-brand-50/20' : 'border-slate-200 p-10 hover:bg-slate-50 hover:border-brand-300 cursor-pointer'}`}>
                                    {audioFile ? (
                                        <div className="relative w-full h-64 bg-slate-900 flex items-center justify-center">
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
                            
                            <div className="flex-1 flex flex-col">
                                <div className="flex justify-between items-center mb-4">
                                    <label className="block text-sm font-bold uppercase tracking-wider text-slate-400">Transcription Result</label>
                                    {transcription && (
                                        <button 
                                            onClick={handleSaveTranscription}
                                            className="text-xs flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-100 transition-colors"
                                        >
                                            <BookPlus className="w-3 h-3" /> Save Audio & Text
                                        </button>
                                    )}
                                </div>
                                <div className={`flex-1 rounded-3xl border border-slate-200 p-10 relative min-h-[400px] transition-all ${transcription ? 'bg-white shadow-inner' : 'bg-slate-50'}`}>
                                    {loading ? (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                                            <Loader2 className="w-10 h-10 animate-spin mb-4 text-brand-500" />
                                            <p className="font-medium animate-pulse">Initializing transcription...</p>
                                        </div>
                                    ) : transcription ? (
                                        <div className="prose prose-slate max-w-none text-slate-700 whitespace-pre-wrap font-serif leading-loose text-lg animate-fade-in">
                                            {transcription}
                                        </div>
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300">
                                            <Mic className="w-16 h-16 mb-4 stroke-[1.5]" />
                                            <p className="font-medium text-lg">System is waiting to listen...</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-6 md:p-12 relative">
                         {showCloneModal && (
                             <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm z-20 flex items-center justify-center p-6 animate-fade-in rounded-3xl">
                                 <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-xl w-full p-8 max-h-[90vh] overflow-y-auto flex flex-col">
                                     <div className="flex justify-between items-center mb-6">
                                         <div>
                                             <h3 className="text-2xl font-bold text-slate-900 font-serif">Sync a Voice</h3>
                                             <p className="text-slate-500 text-sm mt-1">Create a digital replica of your voice or a loved one.</p>
                                         </div>
                                         <button onClick={handleCloseCloneModal} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                                             <X className="w-6 h-6" />
                                         </button>
                                     </div>
                                     
                                     <div className="space-y-6 flex-1 overflow-y-auto pr-2">
                                         <div className="grid grid-cols-2 gap-4">
                                             <div>
                                                 <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Voice Name</label>
                                                 <input 
                                                    type="text" 
                                                    value={cloneName}
                                                    onChange={(e) => setCloneName(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                                    placeholder="e.g. My Legacy Voice"
                                                 />
                                             </div>
                                             <div>
                                                 <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Description</label>
                                                 <input 
                                                    type="text" 
                                                    value={cloneDesc}
                                                    onChange={(e) => setCloneDesc(e.target.value)}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                                    placeholder="e.g. Warm, Soft, Elderly"
                                                 />
                                             </div>
                                         </div>

                                         <div>
                                             <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Audio Samples</label>
                                             <div 
                                                className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center cursor-pointer relative hover:bg-purple-50 hover:border-purple-300 transition-colors group bg-slate-50/50"
                                                onClick={() => fileInputRef.current?.click()}
                                             >
                                                <input 
                                                    type="file" 
                                                    multiple 
                                                    onChange={handleCloneFiles} 
                                                    accept="audio/*" 
                                                    className="hidden" 
                                                    ref={fileInputRef}
                                                />
                                                <div className="w-14 h-14 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-3 text-purple-500 group-hover:scale-110 transition-transform">
                                                    <Upload className="w-6 h-6" />
                                                </div>
                                                <p className="text-sm font-bold text-slate-700">Click to upload samples</p>
                                                <p className="text-xs text-slate-400 mt-1">MP3, WAV, M4A up to 10MB each</p>
                                             </div>
                                             
                                             {cloneFiles.length > 0 && (
                                                 <div className="mt-4 space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100 max-h-40 overflow-y-auto">
                                                     {cloneFiles.map((file, idx) => (
                                                         <div key={idx} className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm group">
                                                             <div className="flex items-center gap-3 overflow-hidden">
                                                                 <div className="w-8 h-8 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer hover:bg-purple-200" onClick={() => playFilePreview(file)}>
                                                                     <Play className="w-3 h-3 ml-0.5" />
                                                                 </div>
                                                                 <span className="truncate text-xs font-medium text-slate-600">{file.name}</span>
                                                             </div>
                                                             <button onClick={() => handleRemoveCloneFile(idx)} className="text-slate-300 hover:text-red-500 p-1.5 rounded-md hover:bg-red-50 transition-colors">
                                                                 <Trash className="w-4 h-4" />
                                                             </button>
                                                         </div>
                                                     ))}
                                                 </div>
                                             )}
                                         </div>
                                     </div>
                                         
                                     <div className="flex gap-3 pt-6 mt-2 border-t border-slate-100">
                                         <button onClick={handleCloseCloneModal} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl border border-transparent transition-colors">Cancel</button>
                                         <button 
                                            onClick={handleCloneVoice} 
                                            disabled={cloningLoading || !cloneName || cloneFiles.length === 0}
                                            className="flex-[2] bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 transition-all active:scale-95"
                                         >
                                             {cloningLoading ? <Loader2 className="animate-spin w-5 h-5" /> : (
                                                 <>
                                                    <Wand2 className="w-4 h-4" /> Start Syncing Process
                                                 </>
                                             )}
                                         </button>
                                     </div>
                                 </div>
                             </div>
                         )}

                         <div className="flex flex-col lg:flex-row gap-12">
                            <div className="w-full lg:w-96 space-y-6 flex-shrink-0">
                                <div className="bg-slate-50 p-1.5 rounded-2xl flex shadow-inner border border-slate-100">
                                    <button 
                                        onClick={() => setVoiceProvider('gemini')}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${voiceProvider === 'gemini' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        Standard
                                    </button>
                                    <button 
                                        onClick={() => setVoiceProvider('elevenlabs')}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${voiceProvider === 'elevenlabs' ? 'bg-white shadow text-purple-600 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        Advanced
                                    </button>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-4">
                                        <label className="block text-sm font-bold uppercase tracking-wider text-slate-400">Select Voice</label>
                                        <button 
                                            onClick={() => {
                                                if(!elevenKey) { setShowSettings(true); return; }
                                                if(voiceProvider !== 'elevenlabs') setVoiceProvider('elevenlabs');
                                                setShowCloneModal(true);
                                            }}
                                            className="text-xs flex items-center gap-1 bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg font-bold hover:bg-purple-100 transition-colors border border-purple-100"
                                        >
                                            <Plus className="w-3 h-3" /> Sync New Voice
                                        </button>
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
                                                    {selectedVoice === voice && <div className="w-3 h-3 rounded-full bg-brand-500 shadow-[0_0_10px_rgba(180,148,31,0.5)]"></div>}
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
                                                        <div className="flex items-center gap-2">
                                                            {voice.preview_url && (
                                                                <div 
                                                                    onClick={(e) => playPreview(e, voice.preview_url)}
                                                                    className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-purple-600 transition-colors"
                                                                >
                                                                    <Play className="w-4 h-4" />
                                                                </div>
                                                            )}
                                                            {selectedElevenVoiceId === voice.voice_id && <Check className="w-5 h-5 text-purple-500" />}
                                                        </div>
                                                    </button>
                                                ))
                                            ) : (
                                                <div className="text-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
                                                    <Volume2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                                    <p className="mb-2 text-sm font-medium">No voices found.</p>
                                                    <button onClick={() => setShowSettings(true)} className="text-purple-600 font-bold hover:underline text-sm">Configure key</button>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                                
                                <div className="space-y-3 pt-4 border-t border-slate-100">
                                    <button 
                                        handleSpeak={handleSpeak}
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
                                                <Check className="w-4 h-4" /> Active Voice
                                            </>
                                        ) : (
                                            <>
                                                <Star className="w-4 h-4" /> Set as Main Voice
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
