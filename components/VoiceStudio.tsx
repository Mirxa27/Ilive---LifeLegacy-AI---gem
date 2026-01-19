
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Volume2, FileAudio, Play, Loader2, Upload, StopCircle, Music, Wand2, Settings, Key, Plus, Trash, Check, Star, Activity, X, BookPlus, HeartPulse, ArrowLeft, Sparkles } from 'lucide-react';
import { transcribeAudio, generateSpeech, playPCMData } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService from '../services/storageService';
import { ElevenLabsVoice, UserProfileData } from '../types';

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
    
    // Transcribe State
    const [audioFile, setAudioFile] = useState<{data: string, type: string, name: string} | null>(null);
    const [transcription, setTranscription] = useState('');
    const [isProcessingAudio, setIsProcessingAudio] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // TTS State
    const [textToSpeak, setTextToSpeak] = useState('');
    const [isPlaying, setIsPlaying] = useState(false);
    
    // Refs
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const storedKey = StorageService.Integrations.getElevenLabsKey();
        if (storedKey) {
            setElevenKey(storedKey);
            fetchElevenVoices(storedKey);
        }
    }, []);

    useEffect(() => {
        return () => stopAudio();
    }, []);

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
            } catch (e) { }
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
        if (typeof Toastify !== 'undefined') Toastify({ text: "Authentication Link Secure", style: { background: "#10b981" } }).showToast();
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
        
        // Gold Gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#B4941F'); 
        gradient.addColorStop(1, '#F9F1D8'); 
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
            const barHeight = Math.max(4, Math.min(height, avg * height * 4)); 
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
                            }, 150);
                        } catch (err) { console.error(err); }
                        setIsProcessingAudio(false);
                    }
                };
                reader.readAsDataURL(file);
            } catch (err) {
                if (typeof Toastify !== 'undefined') Toastify({ text: "Processing Failed", style: { background: "#ef4444" } }).showToast();
                setIsProcessingAudio(false);
            }
        }
    };

    const clearAudio = () => {
        setAudioFile(null);
        setTranscription('');
    };

    const handleCloneFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles: File[] = Array.from(e.target.files || []);
            const validFiles = newFiles.filter(f => f.size < 10 * 1024 * 1024);
            if (validFiles.length > 0) setCloneFiles(prev => [...prev, ...validFiles]);
        }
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
                if (onSave && userProfile) {
                     const updatedProfile = {
                        ...userProfile,
                        voicePreference: { provider: 'elevenlabs' as const, voiceId: result.voice_id, name: cloneName }
                    };
                    onSave(updatedProfile);
                    if (typeof Toastify !== 'undefined') Toastify({ text: "Voice Identity Cloned & Set as Primary", style: { background: "#10b981" } }).showToast();
                }
            }
            setShowCloneModal(false);
        } catch (e: any) {
             if (typeof Toastify !== 'undefined') Toastify({ text: "Timbre Sync Failed", style: { background: "#ef4444" } }).showToast();
        } finally { setCloningLoading(false); }
    };

    const handleTranscribe = async () => {
        if (!audioFile) return;
        setLoading(true);
        setTranscription('');
        try {
            const base64 = audioFile.data.split(',')[1];
            const text = await transcribeAudio(base64, audioFile.type);
            setTranscription(text);
        } catch (error: any) {
            if (typeof Toastify !== 'undefined') Toastify({ text: "Analysis Failed", style: { background: "#ef4444" } }).showToast();
        } finally { setLoading(false); }
    };

    const handleSpeak = async () => {
        if (!textToSpeak) return;
        if (isPlaying) { stopAudio(); return; }
        setLoading(true);
        try {
            if (voiceProvider === 'gemini') {
                const audioData = await generateSpeech(textToSpeak, selectedVoice);
                setLoading(false);
                setIsPlaying(true);
                const source = await playPCMData(audioData);
                audioSourceRef.current = source;
                source.onended = () => setIsPlaying(false);
            } else {
                if (!elevenKey) { setShowSettings(true); throw new Error("Key Required"); }
                const blob = await ElevenLabsService.textToSpeech(elevenKey, selectedElevenVoiceId, textToSpeak);
                setLoading(false);
                setIsPlaying(true);
                const audio = ElevenLabsService.playAudio(blob);
                htmlAudioRef.current = audio;
                audio.onended = () => setIsPlaying(false);
            }
        } catch (error: any) {
            setLoading(false);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Vocal Synthesis Failed", style: { background: "#ef4444" } }).showToast();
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
        onSave({ ...userProfile, voicePreference: newPreference });
        if (typeof Toastify !== 'undefined') Toastify({ text: "Primary Identity Updated", style: { background: "#10b981" } }).showToast();
    };

    return (
        <div className="max-w-6xl mx-auto pb-20 relative animate-fade-in px-4">
             <header className="mb-10 md:mb-14 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 md:gap-8 pt-6">
                <div>
                    <h2 className="text-4xl sm:text-5xl font-black text-foreground font-serif tracking-tighter flex items-center gap-4">
                        <div className="bg-amber-100 dark:bg-amber-900/30 p-2.5 sm:p-3 rounded-[1.5rem] text-amber-600 shadow-sm ring-1 ring-amber-200/50">
                            <Volume2 className="w-8 h-8 sm:w-10 sm:h-10" />
                        </div>
                        Timbre Archive
                    </h2>
                    <p className="text-muted-foreground mt-3 text-lg sm:text-xl font-light">Capture your unique vocal fingerprint for future generations.</p>
                </div>
                
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <button 
                        onClick={() => setShowSettings(!showSettings)}
                        className={`p-3 sm:p-4 rounded-full border-2 transition-all shadow-sm active:scale-95 ${elevenKey ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 border-emerald-200' : 'bg-card text-muted-foreground border-border hover:text-primary'}`}
                    >
                        <Settings className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    
                    <div className="bg-muted/50 p-1 rounded-[1.5rem] shadow-inner inline-flex border border-border flex-1 md:flex-none">
                        <button onClick={() => setActiveTab('transcribe')} className={`flex-1 md:flex-none px-6 sm:px-8 py-3 rounded-[1.2rem] text-xs sm:text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'transcribe' ? 'bg-background shadow-lg text-foreground scale-105' : 'text-muted-foreground hover:text-foreground'}`}>Analyze</button>
                        <button onClick={() => setActiveTab('tts')} className={`flex-1 md:flex-none px-6 sm:px-8 py-3 rounded-[1.2rem] text-xs sm:text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'tts' ? 'bg-background shadow-lg text-foreground scale-105' : 'text-muted-foreground hover:text-foreground'}`}>Synthesize</button>
                    </div>
                </div>
            </header>

            {showSettings && (
                <div className="mb-10 bg-slate-900 text-white p-8 md:p-10 rounded-[2.5rem] md:rounded-[3rem] shadow-2xl animate-slide-up relative overflow-hidden border border-slate-800 group">
                    <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                        <Key className="w-48 h-48" />
                    </div>
                    <h3 className="text-xl md:text-2xl font-black mb-4 flex items-center gap-3 font-serif tracking-tight">
                        <Wand2 className="w-6 h-6 md:w-8 md:h-8 text-amber-400" /> 
                        Advanced Identity Synthesis
                    </h3>
                    <p className="text-slate-400 text-base md:text-lg mb-8 max-w-2xl font-light">
                        Authenticate with ElevenLabs to unlock high-fidelity voice cloning. Your identity credentials are stored exclusively on this local hardware vault.
                    </p>
                    <div className="flex flex-col md:flex-row gap-4 max-w-xl">
                        <input 
                            type="password" 
                            value={elevenKey}
                            onChange={(e) => setElevenKey(e.target.value)}
                            placeholder="xi-api-key..."
                            className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:ring-8 focus:ring-primary/5 outline-none transition-all"
                        />
                        <button onClick={handleSaveKey} className="bg-white text-slate-900 hover:bg-legacy-gold hover:text-white px-10 py-4 rounded-2xl font-black transition-all shadow-xl active:scale-95">Link Credentials</button>
                    </div>
                </div>
            )}

            <div className="bg-card rounded-[2.5rem] md:rounded-[3.5rem] shadow-card border border-border overflow-hidden min-h-[500px] md:min-h-[700px] animate-fade-in relative">
                {activeTab === 'transcribe' ? (
                    <div className="p-6 md:p-12 h-full flex flex-col lg:flex-row gap-10 lg:gap-16">
                        <div className="w-full lg:w-1/3 space-y-8 md:space-y-10">
                            <div>
                                <label className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground mb-4 md:mb-6 block">Timbre Sample</label>
                                <div className={`border-2 border-dashed rounded-[2rem] md:rounded-[2.5rem] transition-all relative group bg-muted/20 overflow-hidden aspect-square flex flex-col items-center justify-center ${audioFile ? 'border-primary/50' : 'border-border hover:border-primary hover:bg-muted cursor-pointer'}`}>
                                    {audioFile ? (
                                        <div className="relative w-full h-full bg-slate-900 p-6 md:p-8 flex flex-col justify-between">
                                            <div className="flex-1 flex items-center justify-center">
                                                <canvas ref={canvasRef} className="w-full h-24 md:h-32 opacity-90" />
                                            </div>
                                            <div className="flex justify-between items-end">
                                                <div className="overflow-hidden">
                                                    <p className="font-black text-white text-lg md:text-xl truncate">{audioFile.name}</p>
                                                    <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-1">Sample Synchronized</p>
                                                </div>
                                                <button onClick={clearAudio} className="p-3 bg-white/10 hover:bg-red-500 text-white rounded-full transition-colors"><X className="w-5 h-5" /></button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center p-8 md:p-12">
                                            <input type="file" onChange={handleAudioUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept="audio/*" />
                                            <div className="w-20 h-20 md:w-24 md:h-24 bg-background rounded-[2rem] flex items-center justify-center mx-auto mb-6 md:mb-8 shadow-xl border border-border group-hover:scale-110 transition-transform">
                                                {isProcessingAudio ? <Activity className="w-10 h-10 md:w-12 md:h-12 text-primary animate-pulse" /> : <FileAudio className="w-10 h-10 md:w-12 md:h-12 text-primary" />}
                                            </div>
                                            <p className="font-black text-xl md:text-2xl font-serif">Upload Record</p>
                                            <p className="text-xs md:text-sm text-muted-foreground mt-3 font-medium">MP3 or WAV up to 10MB</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <button onClick={handleTranscribe} disabled={!audioFile || loading} className="w-full bg-primary text-primary-foreground font-black py-5 md:py-6 rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-4 text-base md:text-lg active:scale-95 disabled:opacity-50 hover:scale-[1.02]">
                                {loading ? <Loader2 className="animate-spin w-5 h-5 md:w-6 md:h-6" /> : <Wand2 className="w-5 h-5 md:w-6 md:h-6" />}
                                Analyze Linguistic Mesh
                            </button>
                        </div>
                        
                        <div className="flex-1 flex flex-col">
                            <label className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground mb-4 md:mb-6 block">Linguistic Decomposition</label>
                            <div className={`flex-1 rounded-[2rem] md:rounded-[2.5rem] border border-border p-8 md:p-12 relative min-h-[300px] md:min-h-[500px] shadow-inner transition-all ${transcription ? 'bg-background' : 'bg-muted/5'}`}>
                                {loading ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                                        <div className="w-16 h-16 md:w-20 md:h-20 relative mb-6">
                                            <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                                            <div className="absolute inset-0 border-4 border-t-primary rounded-full animate-spin"></div>
                                        </div>
                                        <p className="font-black uppercase tracking-[0.2em] animate-pulse text-xs">Decoding vocal patterns...</p>
                                    </div>
                                ) : transcription ? (
                                    <div className="prose prose-slate dark:prose-invert max-w-none text-foreground whitespace-pre-wrap font-serif leading-loose text-lg md:text-xl italic animate-fade-in">
                                        "{transcription}"
                                        <div className="mt-8 md:mt-12 pt-6 md:pt-8 border-t border-border flex justify-end">
                                            <button onClick={() => { StorageService.Journal.add({ id: Date.now().toString(), title: "Vocal Memory", content: transcription, date: new Date().toLocaleDateString() }); if(typeof Toastify !== 'undefined') Toastify({text: "Memory Archived", style: {background: "#10b981"}}).showToast(); }} className="bg-muted hover:bg-primary hover:text-white px-6 md:px-8 py-3 md:py-4 rounded-xl font-black text-[10px] md:text-xs uppercase tracking-widest flex items-center gap-3 transition-all"><BookPlus className="w-4 h-4" /> Archive to Journal</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/30 opacity-40">
                                        <Mic className="w-20 h-20 md:w-24 md:h-24 mb-6 stroke-[1]" />
                                        <p className="font-serif text-xl md:text-2xl italic">Waiting for resonance...</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-6 md:p-12 relative h-full flex flex-col lg:flex-row gap-10 lg:gap-16">
                         {/* Cloning Overlay */}
                         {showCloneModal && (
                             <div className="absolute inset-0 bg-background/95 backdrop-blur-xl z-30 flex items-center justify-center p-4 md:p-8 animate-fade-in">
                                 <div className="bg-card border border-border shadow-[0_0_100px_rgba(0,0,0,0.1)] rounded-[2.5rem] md:rounded-[3rem] max-w-2xl w-full p-8 md:p-12 relative overflow-hidden">
                                     <div className="absolute top-0 right-0 p-8 md:p-12 opacity-[0.03]">
                                        <Sparkles className="w-48 h-48" />
                                     </div>
                                     <div className="flex justify-between items-center mb-8 md:mb-10">
                                         <div>
                                             <h3 className="text-3xl md:text-4xl font-black text-foreground font-serif tracking-tight">Identity Clone</h3>
                                             <p className="text-muted-foreground mt-2 text-sm md:text-lg font-light">Create a digital replication of your vocal timbre.</p>
                                         </div>
                                         <button onClick={() => setShowCloneModal(false)} className="p-3 hover:bg-muted rounded-full transition-colors"><X className="w-6 h-6" /></button>
                                     </div>
                                     <div className="space-y-6 md:space-y-8">
                                         <input type="text" value={cloneName} onChange={(e) => setCloneName(e.target.value)} className="w-full bg-muted/50 border border-border rounded-2xl px-6 py-4 text-lg md:text-xl font-serif outline-none focus:ring-8 focus:ring-primary/5 transition-all" placeholder="Identity Label (e.g. My Legacy Voice)" />
                                         <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-border rounded-[2rem] p-10 md:p-16 text-center cursor-pointer hover:border-primary hover:bg-muted/30 transition-all group">
                                            <input type="file" multiple onChange={handleCloneFiles} accept="audio/*" className="hidden" ref={fileInputRef} />
                                            <div className="w-16 h-16 md:w-20 md:h-20 bg-background rounded-[1.5rem] shadow-xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                                                <Upload className="w-8 h-8 md:w-10 md:h-10 text-primary" />
                                            </div>
                                            <p className="font-black text-lg md:text-xl font-serif">Upload Identity Samples</p>
                                            <p className="text-xs md:text-sm text-muted-foreground mt-2 font-medium">Provide 5-10 minutes of clear speech for 99% fidelity.</p>
                                            {cloneFiles.length > 0 && <p className="mt-4 text-primary font-black uppercase text-xs tracking-widest">{cloneFiles.length} Samples Staged</p>}
                                         </div>
                                         <button onClick={handleCloneVoice} disabled={cloningLoading || !cloneName || cloneFiles.length === 0} className="w-full bg-primary text-primary-foreground font-black py-5 md:py-6 rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-4 text-base md:text-lg active:scale-95 disabled:opacity-50">
                                             {cloningLoading ? <Loader2 className="animate-spin w-6 h-6" /> : <><Wand2 className="w-6 h-6" /> Initialize Timbre Sync</>}
                                         </button>
                                     </div>
                                 </div>
                             </div>
                         )}

                         <div className="w-full lg:w-96 space-y-6 md:space-y-8 flex-shrink-0 order-2 lg:order-1">
                            <div className="bg-muted p-1.5 rounded-[1.5rem] flex shadow-inner border border-border">
                                <button onClick={() => setVoiceProvider('gemini')} className={`flex-1 py-3 rounded-[1.2rem] text-xs font-black uppercase tracking-widest transition-all ${voiceProvider === 'gemini' ? 'bg-background shadow-lg text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>Gemini</button>
                                <button onClick={() => setVoiceProvider('elevenlabs')} className={`flex-1 py-3 rounded-[1.2rem] text-xs font-black uppercase tracking-widest transition-all ${voiceProvider === 'elevenlabs' ? 'bg-background shadow-lg text-primary' : 'text-muted-foreground hover:text-foreground'}`}>ElevenLabs</button>
                            </div>

                            <div className="space-y-4 md:space-y-6">
                                <div className="flex justify-between items-center px-2">
                                    <label className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Select Archetype</label>
                                    <button onClick={() => { if(!elevenKey) { setShowSettings(true); return; } setVoiceProvider('elevenlabs'); setShowCloneModal(true); }} className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-2 hover:underline"><Plus className="w-3 h-3" /> New Clone</button>
                                </div>
                                <div className="space-y-3 max-h-[300px] md:max-h-[450px] overflow-y-auto pr-3 scrollbar-hide">
                                    {voiceProvider === 'gemini' ? (
                                        ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir'].map(voice => (
                                            <button key={voice} onClick={() => setSelectedVoice(voice)} className={`w-full flex items-center justify-between p-4 md:p-5 rounded-2xl border-2 transition-all group ${selectedVoice === voice ? 'border-primary bg-primary/5 ring-4 ring-primary/5 shadow-lg' : 'border-transparent bg-muted/20 hover:bg-muted/40 hover:border-border'}`}>
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-[1rem] flex items-center justify-center transition-all ${selectedVoice === voice ? 'bg-primary text-white shadow-xl' : 'bg-background text-muted-foreground shadow-sm'}`}><Music className="w-5 h-5 md:w-6 md:h-6" /></div>
                                                    <span className="font-black text-base md:text-lg font-serif">{voice}</span>
                                                </div>
                                                {selectedVoice === voice && <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_15px_rgba(var(--primary),0.5)]"></div>}
                                            </button>
                                        ))
                                    ) : (
                                        elevenVoices.length > 0 ? (
                                            elevenVoices.map(voice => (
                                                <button key={voice.voice_id} onClick={() => { setSelectedElevenVoiceId(voice.voice_id); setElevenVoiceName(voice.name); }} className={`w-full flex items-center justify-between p-4 md:p-5 rounded-2xl border-2 transition-all group ${selectedElevenVoiceId === voice.voice_id ? 'border-primary bg-primary/5 ring-4 ring-primary/5 shadow-lg' : 'border-transparent bg-muted/20 hover:bg-muted/40 hover:border-border'}`}>
                                                    <div className="flex items-center gap-4">
                                                        <div className={`w-10 h-10 md:w-12 md:h-12 rounded-[1rem] flex items-center justify-center transition-all ${selectedElevenVoiceId === voice.voice_id ? 'bg-primary text-white shadow-xl' : 'bg-background text-muted-foreground shadow-sm'}`}><HeartPulse className="w-5 h-5 md:w-6 md:h-6" /></div>
                                                        <div className="text-left"><span className="font-black text-base md:text-lg font-serif block leading-none truncate max-w-[120px]">{voice.name}</span><span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mt-1 block">{voice.category}</span></div>
                                                    </div>
                                                    {selectedElevenVoiceId === voice.voice_id && <Check className="w-5 h-5 text-primary stroke-[3]" />}
                                                </button>
                                            ))
                                        ) : (
                                            <div className="text-center py-16 md:py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border opacity-50"><Volume2 className="w-12 h-12 mx-auto mb-4" /><p className="text-xs font-black uppercase tracking-widest">Connect ElevenLabs</p></div>
                                        )
                                    )}
                                </div>
                            </div>
                            
                            <div className="pt-6 md:pt-8 border-t border-border space-y-4">
                                <button onClick={handleSpeak} disabled={!textToSpeak || loading} className={`w-full font-black py-5 md:py-6 rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-4 text-lg md:text-xl active:scale-95 disabled:opacity-50 ${isPlaying ? 'bg-red-500 text-white shadow-red-500/20' : 'bg-primary text-primary-foreground'}`}>
                                    {loading ? <Loader2 className="animate-spin w-6 h-6 md:w-7 md:h-7" /> : isPlaying ? <><StopCircle className="w-6 h-6 md:w-7 md:h-7" /> Halt Synthesis</> : <><Play className="w-6 h-6 md:w-7 md:h-7 fill-current" /> Initialize Resonance</>}
                                </button>
                                <button onClick={handleSetAsAssistant} className="w-full flex items-center justify-center gap-3 py-4 text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-xl transition-all"><Star className="w-4 h-4" /> Set as Primary Identity</button>
                            </div>
                         </div>
                         
                         <div className="flex-1 flex flex-col order-1 lg:order-2">
                             <div className="flex justify-between items-center mb-4 md:mb-6">
                                <label className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground">Synthesis Buffer</label>
                                {isPlaying && (
                                    <div className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-1.5 rounded-full border border-emerald-100 shadow-sm animate-fade-in">
                                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                                        <span className="text-[10px] font-black uppercase tracking-widest">Resonance Active</span>
                                    </div>
                                )}
                             </div>
                             <textarea value={textToSpeak} onChange={(e) => setTextToSpeak(e.target.value)} className="w-full flex-1 bg-muted/5 border border-border rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 outline-none resize-none text-xl md:text-2xl leading-relaxed font-serif placeholder:text-muted-foreground/30 shadow-inner focus:bg-background focus:ring-8 focus:ring-primary/5 focus:border-primary transition-all text-foreground min-h-[300px]" placeholder="Input narrative script for vocal calibration..." />
                         </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VoiceStudio;
