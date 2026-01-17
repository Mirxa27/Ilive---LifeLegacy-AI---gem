
import React, { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, Settings, Plus, Upload, Loader2, ArrowLeft, MoreHorizontal, Activity, X, Wand2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LiveClient } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService, { PersonaTrainingService, JournalService } from '../services/storageService';
import { UserProfileData, JournalEntry, ElevenLabsVoice } from '../types';

declare var Toastify: any;

interface LiveAvatarProps {
    userProfile?: UserProfileData;
}

const LiveAvatar: React.FC<LiveAvatarProps> = ({ userProfile }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [transcript, setTranscript] = useState<{user: string, model: string}>({ user: '', model: '' });
    const [volume, setVolume] = useState(0);
    const clientRef = useRef<LiveClient | null>(null);
    const sessionTranscriptRef = useRef<string>("");
    
    const animationFrameRef = useRef<number>(0);
    const textBufferRef = useRef<string>("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Voice State
    const [showVoiceMenu, setShowVoiceMenu] = useState(false);
    const [showCloneModal, setShowCloneModal] = useState(false);
    const [elevenVoices, setElevenVoices] = useState<ElevenLabsVoice[]>([]);
    const [cloneName, setCloneName] = useState('');
    const [cloneDesc, setCloneDesc] = useState('');
    const [cloneFiles, setCloneFiles] = useState<File[]>([]);
    const [cloningLoading, setCloningLoading] = useState(false);
    const [voiceProvider, setVoiceProvider] = useState<'gemini' | 'elevenlabs'>('gemini');
    const [selectedVoiceId, setSelectedVoiceId] = useState('Zephyr');
    const [elevenKey, setElevenKey] = useState('');

    useEffect(() => {
        const key = StorageService.Integrations.getElevenLabsKey();
        setElevenKey(key);
        if (key) fetchElevenVoices(key);

        if (userProfile?.voicePreference) {
            setVoiceProvider(userProfile.voicePreference.provider);
            setSelectedVoiceId(userProfile.voicePreference.voiceId);
        }
    }, [userProfile]);

    const fetchElevenVoices = async (key: string) => {
        try {
            const voices = await ElevenLabsService.getVoices(key);
            setElevenVoices(voices);
        } catch (e) { console.error("Failed to fetch voices", e); }
    };

    const handleCloneFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) setCloneFiles(prev => [...prev, ...Array.from(e.target.files || [])]);
    };

    const handleCloneVoice = async () => {
        if (!cloneName || cloneFiles.length === 0) return;
        setCloningLoading(true);
        try {
            const result = await ElevenLabsService.cloneVoice(elevenKey, cloneName, cloneDesc, cloneFiles);
            await fetchElevenVoices(elevenKey);
            if (result && result.voice_id) {
                setVoiceProvider('elevenlabs');
                setSelectedVoiceId(result.voice_id);
            }
            setShowCloneModal(false);
            setCloneName(''); setCloneDesc(''); setCloneFiles([]);
            setShowVoiceMenu(false); 
            if (typeof Toastify !== 'undefined') Toastify({ text: "Voice Cloned!", style: { background: "#10b981" } }).showToast();
        } catch (e: any) {
             if (typeof Toastify !== 'undefined') Toastify({ text: e.message, style: { background: "#ef4444" } }).showToast();
        } finally { setCloningLoading(false); }
    };

    const updateVolume = () => {
        if (clientRef.current && isConnected) {
            const vol = clientRef.current.getVolume();
            setVolume(prev => {
                const target = vol;
                return prev + (target - prev) * 0.15;
            });
        } else {
            setVolume(prev => Math.max(0, prev - 5));
        }
        if (isConnected || volume > 0) animationFrameRef.current = requestAnimationFrame(updateVolume);
    };

    const processExternalTTS = async (textChunk: string) => {
        textBufferRef.current += textChunk;
        const sentenceRegex = /(.+?[.!?])\s+/;
        let match = textBufferRef.current.match(sentenceRegex);
        while (match) {
            const sentence = match[1].trim();
            textBufferRef.current = textBufferRef.current.substring(match[0].length);
            if (sentence && elevenKey && selectedVoiceId) {
                try {
                    const audioBlob = await ElevenLabsService.textToSpeech(elevenKey, selectedVoiceId, sentence);
                    if (clientRef.current) await clientRef.current.playExternalAudio(audioBlob);
                } catch (e) { console.error("TTS Error", e); }
            }
            match = textBufferRef.current.match(sentenceRegex);
        }
    };

    const buildSystemInstruction = () => {
        if (!userProfile) return "You are a warm, engaging biographer.";

        const trainingData = PersonaTrainingService.getAllResponses();
        const deepContext = trainingData.length > 0 
            ? trainingData.map(t => `Q: ${t.question} -> A: ${t.answer}`).join('\n')
            : "No deep training available.";

        const family = StorageService.Family.getAll().map(f => `${f.name} (${f.relation})`).join(', ');
        
        return `
        SYSTEM: You are the AI Biographer and Digital Twin of ${userProfile.name}.
        GOAL: Interview the user to extract memories, OR represent the user's persona based on training.
        CONTEXT: Bio: ${userProfile.bio}. Family: ${family}.
        DEEP TRAINING: ${deepContext}
        STYLE: Be warm, patient, and deeply curious. If the user is silent, gently prompt for a memory.
        `;
    };

    const toggleConnection = async () => {
        if (isConnected) {
            await disconnectAndSave();
        } else {
            setIsConnecting(true);
            try {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                const ctx = new AudioContextClass();
                await ctx.resume();
                ctx.close();

                sessionTranscriptRef.current = ""; 
                textBufferRef.current = ""; 
                
                const client = new LiveClient((inText, outText) => {
                    setTranscript(prev => {
                        if (inText && inText !== prev.user) sessionTranscriptRef.current += `User: ${inText}\n`;
                        if (outText && outText !== prev.model) sessionTranscriptRef.current += `AI: ${outText}\n`;
                        return { user: inText || prev.user, model: outText || prev.model };
                    });
                });

                const isElevenLabs = voiceProvider === 'elevenlabs' && !!elevenKey;
                
                await client.connect({
                    systemInstruction: buildSystemInstruction(),
                    voiceName: isElevenLabs ? 'Zephyr' : (selectedVoiceId || 'Zephyr'), 
                    suppressPlayback: isElevenLabs, 
                    onTextOutputChunk: isElevenLabs ? processExternalTTS : undefined
                });

                clientRef.current = client;
                setIsConnected(true);
                updateVolume(); 
            } catch (error: any) {
                console.error("Failed to connect", error);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Connection failed. Check mic access.", style: { background: "#ef4444" } }).showToast();
                setIsConnected(false);
            } finally { setIsConnecting(false); }
        }
    };

    const disconnectAndSave = async () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (clientRef.current) await clientRef.current.disconnect();
        
        setIsConnected(false);
        clientRef.current = null;
        setVolume(0);

        if (sessionTranscriptRef.current.length > 50) {
            StorageService.Journal.add({
                id: Date.now().toString(),
                title: `Live Interview: ${new Date().toLocaleTimeString()}`,
                content: sessionTranscriptRef.current,
                date: new Date().toLocaleDateString(),
                timestamp: Date.now()
            });
            if (typeof Toastify !== 'undefined') Toastify({ text: "Interview saved", style: { background: "#10b981" } }).showToast();
        }
    };

    // Calculate orb dynamics based on volume
    const coreScale = 1 + (volume / 255) * 1.5;
    const glowOpacity = Math.min(0.2 + (volume / 255) * 0.8, 1);
    const ringSpeed = isConnected ? (volume > 10 ? 2 : 10) : 20;

    return (
        <div className="relative h-[calc(100vh-140px)] flex flex-col justify-between bg-[#020617] rounded-[3rem] overflow-hidden shadow-2xl border border-white/10 group">
            
            {/* Ambient Background */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,rgba(180,148,31,0.08)_0%,transparent_50%)] animate-pulse-slow pointer-events-none"></div>
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03]"></div>
            </div>

            {/* Header */}
            <div className="relative z-20 px-8 py-8 flex justify-between items-center bg-gradient-to-b from-black/40 to-transparent">
                <div className="flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full shadow-[0_0_10px_currentColor] transition-colors duration-500 ${isConnected ? 'bg-red-500 text-red-500 animate-pulse' : 'bg-slate-600 text-slate-600'}`}></div>
                    <span className={`text-[10px] font-black uppercase tracking-[0.3em] ${isConnected ? 'text-white' : 'text-slate-500'}`}>
                        {isConnected ? 'Live Uplink' : 'Offline'}
                    </span>
                </div>
                <button 
                    onClick={() => setShowVoiceMenu(!showVoiceMenu)}
                    disabled={isConnected || isConnecting}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition-all backdrop-blur-md active:scale-95 disabled:opacity-30"
                >
                    <Settings className="w-5 h-5" />
                </button>
            </div>

            {/* THE BIO-ORB */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
                <div className="relative w-80 h-80 flex items-center justify-center">
                    {/* Outer Rings */}
                    <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: ringSpeed, repeat: Infinity, ease: "linear" }}
                        className={`absolute inset-0 rounded-full border border-dashed transition-all duration-1000 ${isConnected ? 'border-legacy-gold/30 opacity-100' : 'border-slate-800 opacity-30'}`}
                    />
                    <motion.div 
                        animate={{ rotate: -360 }}
                        transition={{ duration: ringSpeed * 1.5, repeat: Infinity, ease: "linear" }}
                        className={`absolute inset-8 rounded-full border border-dotted transition-all duration-1000 ${isConnected ? 'border-legacy-gold/20 opacity-100' : 'border-slate-800 opacity-20'}`}
                    />

                    {/* Core Orb */}
                    <div className="relative z-10">
                        {/* Glow Layer */}
                        <div 
                            className="absolute inset-0 rounded-full bg-legacy-gold blur-3xl transition-opacity duration-75"
                            style={{ opacity: glowOpacity, transform: `scale(${coreScale * 1.5})` }}
                        ></div>
                        
                        {/* Main Sphere */}
                        <motion.div 
                            className={`w-32 h-32 rounded-full relative flex items-center justify-center shadow-2xl transition-all duration-300 ${isConnected ? 'bg-gradient-to-br from-amber-300 via-legacy-gold to-amber-900' : 'bg-slate-900 border border-white/10'}`}
                            style={{ scale: coreScale }}
                        >
                            <div className="absolute inset-0 rounded-full bg-black/10 backdrop-blur-[1px]"></div>
                            <div className="absolute top-2 left-4 w-8 h-4 bg-white/40 blur-md rounded-full rotate-[-45deg]"></div>
                            
                            {!isConnected && !isConnecting && <MicOff className="w-10 h-10 text-slate-700" />}
                            {isConnecting && <Loader2 className="w-10 h-10 text-legacy-gold animate-spin" />}
                        </motion.div>
                    </div>
                </div>

                {/* Subtitles / Transcript */}
                <div className="mt-12 px-8 w-full max-w-xl text-center min-h-[100px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                        <motion.p 
                            key={transcript.model || 'waiting'}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className={`font-serif text-2xl md:text-3xl leading-relaxed italic transition-colors duration-500 ${isConnected ? 'text-white drop-shadow-md' : 'text-slate-600'}`}
                        >
                            {isConnecting ? "Establishing Neural Handshake..." : 
                             isConnected ? (transcript.model || "Listening...") : 
                             "Initialize sequence to begin archival."}
                        </motion.p>
                    </AnimatePresence>
                </div>
            </div>

            {/* Controls */}
            <div className="relative z-20 px-8 py-10 flex justify-center">
                <button 
                    onClick={toggleConnection}
                    disabled={isConnecting}
                    className={`h-24 px-12 rounded-full font-black text-sm uppercase tracking-[0.2em] shadow-2xl backdrop-blur-md transition-all flex items-center gap-4 group overflow-hidden relative ${
                        isConnected 
                        ? 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white' 
                        : 'bg-white text-slate-950 hover:scale-105 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]'
                    }`}
                >
                    <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none`}></div>
                    {isConnected ? (
                        <>
                            <span className="relative z-10">Terminate Uplink</span>
                            <Activity className="w-5 h-5 relative z-10" />
                        </>
                    ) : (
                        <>
                            <Mic className="w-5 h-5 relative z-10" />
                            <span className="relative z-10">Begin Resonance</span>
                        </>
                    )}
                </button>
            </div>

            {/* Voice Settings Overlay */}
            <AnimatePresence>
                {showVoiceMenu && (
                    <motion.div 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-xl p-6 flex flex-col"
                    >
                        <div className="flex justify-between items-center mb-8">
                            <h3 className="text-xl font-bold text-white font-serif">Vocal Synthesis</h3>
                            <button onClick={() => setShowVoiceMenu(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors text-white"><ArrowLeft className="w-5 h-5" /></button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto space-y-8 scrollbar-hide">
                            <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Gemini Neural Voices</p>
                                <div className="grid grid-cols-2 gap-3">
                                    {['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir'].map(v => (
                                        <button 
                                            key={v}
                                            onClick={() => { setVoiceProvider('gemini'); setSelectedVoiceId(v); setShowVoiceMenu(false); }}
                                            className={`p-4 rounded-2xl text-left border transition-all ${voiceProvider === 'gemini' && selectedVoiceId === v ? 'bg-legacy-gold text-slate-950 border-legacy-gold' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
                                        >
                                            <span className="font-bold text-sm block">{v}</span>
                                            <span className="text-[10px] opacity-70">Standard Model</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {elevenKey && (
                                <div>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Cloned Identities</p>
                                    <div className="space-y-3">
                                        {elevenVoices.map(v => (
                                            <button 
                                                key={v.voice_id}
                                                onClick={() => { setVoiceProvider('elevenlabs'); setSelectedVoiceId(v.voice_id); setShowVoiceMenu(false); }}
                                                className={`w-full p-4 rounded-2xl text-left border flex justify-between items-center transition-all ${voiceProvider === 'elevenlabs' && selectedVoiceId === v.voice_id ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
                                            >
                                                <span className="font-bold text-sm">{v.name}</span>
                                                <div className="w-2 h-2 bg-indigo-400 rounded-full shadow-[0_0_8px_currentColor]"></div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {elevenKey ? (
                                <button onClick={() => { setShowCloneModal(true); setShowVoiceMenu(false); }} className="w-full py-5 border-2 border-dashed border-white/10 rounded-2xl text-slate-400 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white/5 hover:text-white transition-all">
                                    <Plus className="w-4 h-4" /> Train New Identity
                                </button>
                            ) : (
                                <div className="p-5 bg-amber-900/20 border border-amber-500/20 rounded-2xl text-amber-500 text-xs font-medium text-center">
                                    Configure ElevenLabs in Voice Studio to enable cloning.
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Cloning Modal */}
            <AnimatePresence>
                {showCloneModal && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-background/95 backdrop-blur-xl z-[60] flex items-center justify-center p-8"
                    >
                        <div className="bg-card border border-border shadow-[0_0_100px_rgba(0,0,0,0.1)] rounded-[3rem] max-w-2xl w-full p-12 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-12 opacity-[0.03]">
                                <Sparkles className="w-48 h-48" />
                            </div>
                            <div className="flex justify-between items-center mb-10">
                                <div>
                                    <h3 className="text-4xl font-black text-foreground font-serif tracking-tight">Identity Clone</h3>
                                    <p className="text-muted-foreground mt-2 text-lg font-light">Create a digital replication of your vocal timbre.</p>
                                </div>
                                <button onClick={() => setShowCloneModal(false)} className="p-3 hover:bg-muted rounded-full transition-colors"><X className="w-6 h-6" /></button>
                            </div>
                            <div className="space-y-8">
                                <input type="text" value={cloneName} onChange={(e) => setCloneName(e.target.value)} className="w-full bg-muted/50 border border-border rounded-2xl px-6 py-4 text-xl font-serif outline-none focus:ring-8 focus:ring-primary/5 transition-all" placeholder="Identity Label (e.g. My Legacy Voice)" />
                                <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-border rounded-[2rem] p-16 text-center cursor-pointer hover:border-primary hover:bg-muted/30 transition-all group">
                                    <input type="file" multiple onChange={handleCloneFiles} accept="audio/*" className="hidden" ref={fileInputRef} />
                                    <div className="w-20 h-20 bg-background rounded-[1.5rem] shadow-xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                                        <Upload className="w-10 h-10 text-primary" />
                                    </div>
                                    <p className="font-black text-xl font-serif">Upload Identity Samples</p>
                                    <p className="text-sm text-muted-foreground mt-2 font-medium">Provide 5-10 minutes of clear speech for 99% fidelity.</p>
                                    {cloneFiles.length > 0 && <p className="mt-4 text-primary font-black uppercase text-xs tracking-widest">{cloneFiles.length} Samples Staged</p>}
                                </div>
                                <button onClick={handleCloneVoice} disabled={cloningLoading || !cloneName || cloneFiles.length === 0} className="w-full bg-primary text-primary-foreground font-black py-6 rounded-2xl shadow-2xl transition-all flex items-center justify-center gap-4 text-lg active:scale-95 disabled:opacity-50">
                                    {cloningLoading ? <Loader2 className="animate-spin w-6 h-6" /> : <><Wand2 className="w-6 h-6" /> Initialize Timbre Sync</>}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LiveAvatar;
