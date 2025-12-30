
import React, { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, Settings, Plus, Upload, Loader2, ArrowLeft } from 'lucide-react';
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
        if (clientRef.current) {
            const vol = clientRef.current.getVolume();
            // Smooth volume decay
            setVolume(prev => {
                const target = vol;
                return prev + (target - prev) * 0.2;
            });
        }
        if (isConnected) animationFrameRef.current = requestAnimationFrame(updateVolume);
    };

    const processExternalTTS = async (textChunk: string) => {
        textBufferRef.current += textChunk;
        // Split by sentence terminators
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
        
        GOAL:
        Interview the user to extract memories, OR represent the user's persona based on training.
        
        CONTEXT:
        Bio: ${userProfile.bio}
        Family: ${family}
        
        DEEP TRAINING (MIMIC THESE OPINIONS & TONE):
        ${deepContext}
        
        STYLE:
        Be warm, patient, and deeply curious. If the user is silent, gently prompt for a memory about their childhood or career.
        `;
    };

    const toggleConnection = async () => {
        if (isConnected) {
            await disconnectAndSave();
        } else {
            setIsConnecting(true);
            try {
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
                if (typeof Toastify !== 'undefined') Toastify({ text: "Connection failed.", style: { background: "#ef4444" } }).showToast();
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

    useEffect(() => {
        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            clientRef.current?.disconnect();
        };
    }, []);

    const orbScale = 1 + (volume / 255) * 1.5;

    return (
        <div className="relative h-[calc(100vh-140px)] flex flex-col justify-between bg-card rounded-3xl overflow-hidden shadow-card border border-border">
            {/* Backgrounds */}
            <div className={`absolute inset-0 bg-gradient-to-b from-background to-muted transition-opacity duration-1000 ${isConnected ? 'opacity-0' : 'opacity-100'}`}></div>
            <div className={`absolute inset-0 bg-gradient-to-b from-slate-900 to-black transition-opacity duration-1000 ${isConnected ? 'opacity-100' : 'opacity-0'}`}></div>

            {/* Header */}
            <div className="relative z-10 px-6 py-6 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full animate-pulse ${isConnected ? 'bg-red-500' : 'bg-muted-foreground'}`}></div>
                    <span className={`text-xs font-bold uppercase tracking-widest ${isConnected ? 'text-slate-300' : 'text-muted-foreground'}`}>
                        {isConnected ? 'Live Uplink' : 'Standby'}
                    </span>
                </div>
                <button 
                    onClick={() => setShowVoiceMenu(!showVoiceMenu)}
                    disabled={isConnected || isConnecting}
                    className={`p-2.5 rounded-full backdrop-blur-md border transition-all active:scale-95 ${isConnected ? 'bg-white/10 text-white border-white/10' : 'bg-background text-foreground border-border'}`}
                >
                    <Settings className="w-5 h-5" />
                </button>
            </div>

            {/* Visualizer */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
                <div className="relative w-72 h-72 flex items-center justify-center">
                    <div className={`absolute inset-0 rounded-full border border-dashed transition-all duration-1000 ${isConnected ? 'border-amber-500/20 animate-spin-slow' : 'border-border/50'}`}></div>
                    
                    <div 
                        className={`relative w-32 h-32 rounded-full shadow-2xl transition-all duration-100 flex items-center justify-center ${isConnected ? 'bg-gradient-to-br from-amber-600 to-amber-900 shadow-amber-500/50' : 'bg-gradient-to-br from-muted to-muted/80 shadow-lg'}`}
                        style={{ transform: `scale(${isConnected ? orbScale : 1})` }}
                    >
                        {isConnected ? (
                            <div className="absolute inset-0 rounded-full bg-amber-500 blur-xl opacity-40 animate-pulse"></div>
                        ) : (
                            <MicOff className="w-10 h-10 text-muted-foreground" />
                        )}
                    </div>
                </div>

                <div className="mt-8 px-8 text-center max-w-lg min-h-[80px]">
                    <p className={`text-2xl font-serif font-medium leading-relaxed transition-colors duration-500 ${isConnected ? 'text-white/90' : 'text-muted-foreground'}`}>
                        {isConnecting ? (
                            <span className="flex items-center justify-center gap-2">
                                <Loader2 className="w-5 h-5 animate-spin" /> Establishing Connection...
                            </span>
                        ) : isConnected ? (
                            transcript.model ? `"${transcript.model}"` : "Listening..."
                        ) : (
                            "Ready to record your legacy?"
                        )}
                    </p>
                </div>
            </div>

            {/* Controls */}
            <div className="relative z-10 px-6 py-8 flex justify-center">
                <button 
                    onClick={toggleConnection}
                    disabled={isConnecting}
                    className={`h-20 px-12 rounded-full font-bold text-lg shadow-xl transition-all flex items-center gap-3 active:scale-95 ${
                        isConnected 
                        ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/30' 
                        : 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg'
                    }`}
                >
                    {isConnected ? "End Session" : (
                        <>
                            <Mic className="w-6 h-6" /> Begin Interview
                        </>
                    )}
                </button>
            </div>

            {/* Voice Menu (Overlay) */}
            {showVoiceMenu && (
                <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-md flex flex-col justify-end md:justify-center p-4 animate-fade-in" onClick={() => setShowVoiceMenu(false)}>
                    <div className="bg-card rounded-3xl shadow-2xl w-full max-w-md mx-auto overflow-hidden animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="p-6 border-b border-border flex justify-between items-center">
                            <h3 className="font-bold text-lg text-foreground">Audio Settings</h3>
                            <button onClick={() => setShowVoiceMenu(false)} className="p-2 bg-muted rounded-full active:scale-95"><ArrowLeft className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 max-h-[60vh] overflow-y-auto">
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Gemini Voices</p>
                            <div className="grid grid-cols-2 gap-2 mb-6">
                                {['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir'].map(v => (
                                    <button 
                                        key={v}
                                        onClick={() => { setVoiceProvider('gemini'); setSelectedVoiceId(v); setShowVoiceMenu(false); }}
                                        className={`py-3 px-4 rounded-xl text-sm font-bold text-left transition-all ${voiceProvider === 'gemini' && selectedVoiceId === v ? 'bg-primary text-primary-foreground shadow-md' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                                    >
                                        {v}
                                    </button>
                                ))}
                            </div>

                            {elevenKey && (
                                <>
                                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Cloned Voices</p>
                                    <div className="space-y-2">
                                        {elevenVoices.map(v => (
                                            <button 
                                                key={v.voice_id}
                                                onClick={() => { setVoiceProvider('elevenlabs'); setSelectedVoiceId(v.voice_id); setShowVoiceMenu(false); }}
                                                className={`w-full py-3 px-4 rounded-xl text-sm font-bold text-left flex justify-between ${voiceProvider === 'elevenlabs' && selectedVoiceId === v.voice_id ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-700 hover:bg-purple-100'}`}
                                            >
                                                {v.name}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                            
                            {elevenKey ? (
                                <button onClick={() => { setShowCloneModal(true); setShowVoiceMenu(false); }} className="w-full mt-4 py-4 border-2 border-dashed border-border rounded-xl text-muted-foreground font-bold text-sm flex items-center justify-center gap-2 hover:bg-muted">
                                    <Plus className="w-4 h-4" /> Train New Voice
                                </button>
                            ) : (
                                <div className="mt-4 p-4 bg-amber-50 text-amber-800 text-xs rounded-xl border border-amber-100 font-medium text-center">
                                    Add your ElevenLabs API Key in Voice Studio to unlock voice cloning.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Clone Modal */}
            {showCloneModal && (
                <div className="absolute inset-0 z-50 bg-background flex flex-col p-6 animate-fade-in">
                    <div className="flex justify-between items-center mb-8">
                        <h3 className="text-2xl font-bold font-serif text-foreground">Clone Voice</h3>
                        <button onClick={() => setShowCloneModal(false)} className="p-2 bg-muted rounded-full active:scale-95"><ArrowLeft className="w-6 h-6" /></button>
                    </div>
                    
                    <div className="space-y-6 flex-1 overflow-y-auto">
                        <div>
                            <label className="block text-sm font-bold text-foreground mb-2">Voice Name</label>
                            <input 
                                type="text" 
                                value={cloneName}
                                onChange={(e) => setCloneName(e.target.value)}
                                className="w-full bg-muted border border-border rounded-2xl px-5 py-4 text-lg outline-none focus:ring-2 focus:ring-primary"
                                placeholder="e.g. My Legacy Voice"
                            />
                        </div>
                        
                        <div className="border-2 border-dashed border-border rounded-3xl p-8 text-center relative hover:bg-muted/50 transition-colors">
                            <input type="file" multiple onChange={handleCloneFiles} accept="audio/*" className="absolute inset-0 opacity-0 cursor-pointer" />
                            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                                <Upload className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <p className="font-bold text-foreground">Upload Samples</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {cloneFiles.length > 0 ? `${cloneFiles.length} files` : 'MP3 or WAV'}
                            </p>
                        </div>
                    </div>

                    <button 
                        onClick={handleCloneVoice} 
                        disabled={cloningLoading || !cloneName || cloneFiles.length === 0}
                        className="w-full bg-primary text-primary-foreground font-bold py-5 rounded-2xl text-lg shadow-xl transition-all flex items-center justify-center gap-3"
                    >
                        {cloningLoading ? <Loader2 className="animate-spin w-6 h-6" /> : "Start Training"}
                    </button>
                </div>
            )}
        </div>
    );
};

export default LiveAvatar;
