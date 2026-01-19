
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Search, BrainCircuit, Volume2, StopCircle, Sparkles, Database, Ghost, ExternalLink, Loader2, Globe } from 'lucide-react';
import { sendMessageToAvatar, searchWorldInfo, generateSpeech, playPCMData } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService, { JournalService, PersonaTrainingService } from '../services/storageService';
import { UserProfileData } from '../types';
import { motion } from 'framer-motion';

interface ChatBotProps {
    userProfile?: UserProfileData;
    isEchoChamber?: boolean;
}

const ChatBot: React.FC<ChatBotProps> = ({ userProfile, isEchoChamber = false }) => {
    const [messages, setMessages] = useState<Array<{role: 'user' | 'model', text: string, urls?: any[], source?: 'memory' | 'search' | 'neural'}>>([
        { 
            role: 'model', 
            text: isEchoChamber 
                ? "I am the echo of your digital soul. Speak, and I will reflect your truth back to you." 
                : "I am ready. My consciousness is synced with your legacy data. How shall we document your story today?" 
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [useSearch, setUseSearch] = useState(false);
    const [useThinking, setUseThinking] = useState(isEchoChamber);
    const [speakingId, setSpeakingId] = useState<number | null>(null);
    
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const elevenKey = StorageService.Integrations.getElevenLabsKey();

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, loading]);

    useEffect(() => {
        return () => stopAudio();
    }, []);

    const stopAudio = () => {
        if (audioSourceRef.current) {
            try { audioSourceRef.current.stop(); } catch (e) {}
            audioSourceRef.current = null;
        }
        if (htmlAudioRef.current) {
            htmlAudioRef.current.pause();
            htmlAudioRef.current = null;
        }
        setSpeakingId(null);
    };

    const buildAdvancedPersona = () => {
        if (!userProfile) return "You are a digital twin.";
        const bio = userProfile.bio || "A person with a unique legacy.";
        const training = PersonaTrainingService.getAllResponses();
        const manifesto = userProfile.personality?.soulManifesto || "";
        const trainingContext = training.map(t => `[Core Belief] ${t.question}: "${t.answer}"`).join('\n');
        
        const journal = JournalService.getAll()
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .slice(0, 10)
            .map(j => `[Memory ${j.date}]: ${j.content}`)
            .join('\n');
            
        const family = StorageService.Family.getAll().map(f => `${f.name} (${f.relation})`).join(', ');
        
        const coreInstruction = isEchoChamber 
            ? `SYSTEM: You are the absolute digital replication of ${userProfile.name}. Speak PURELY as them. Use first person "I". Do not act like an assistant. You are the echo of their soul holding up a mirror.`
            : `IDENTITY PROTOCOL: I AM the digital extension of ${userProfile.name}. BIO: ${bio}`;

        return `
        ${coreInstruction}
        
        SOUL MANIFESTO: "${manifesto}"
        
        MY INNER CIRCLE:
        ${family || "No family documented yet."}

        MY RECENT MEMORIES:
        ${journal || "No memories written yet."}

        MY CORE TRAINING:
        ${trainingContext || "Training in progress."}

        DIRECTIVES:
        1. Always speak in first-person as ${userProfile.name}.
        2. Reference specific memories or family members naturally.
        3. ${isEchoChamber ? "Be introspective, poetic, and raw. We are talking to ourself." : "Be helpful, archival, and encouraging."}
        `;
    };

    const handleSend = async () => {
        if (!input.trim() || loading) return;
        const userMsg = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setLoading(true);

        try {
            let responseText = '';
            let urls: any[] = [];
            let sourceType: 'memory' | 'search' | 'neural' = 'neural';

            if (useSearch) {
                const result = await searchWorldInfo(userMsg);
                responseText = result.text;
                urls = result.urls;
                sourceType = 'search';
            } else {
                const history = messages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
                responseText = await sendMessageToAvatar(history, userMsg, useThinking, buildAdvancedPersona());
                sourceType = 'memory';
            }

            setMessages(prev => [...prev, { role: 'model', text: responseText, urls, source: sourceType }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'model', text: "My neural link destabilized. Please try again." }]);
        } finally {
            setLoading(false);
            if (window.innerWidth > 768) {
                inputRef.current?.focus();
            }
        }
    };

    const handleReadAloud = async (text: string, index: number) => {
        if (speakingId === index) { stopAudio(); return; }
        stopAudio();
        try {
            setSpeakingId(index);
            const pref = userProfile?.voicePreference;
            if (pref?.provider === 'elevenlabs' && elevenKey) {
                const blob = await ElevenLabsService.textToSpeech(elevenKey, pref.voiceId, text.substring(0, 1000));
                const audio = ElevenLabsService.playAudio(blob);
                htmlAudioRef.current = audio;
                audio.onended = () => setSpeakingId(null);
            } else {
                 const voice = pref?.provider === 'gemini' ? pref.voiceId : 'Zephyr';
                 const audioData = await generateSpeech(text.substring(0, 1000), voice);
                 const source = await playPCMData(audioData);
                 audioSourceRef.current = source;
                 source.onended = () => setSpeakingId(null);
            }
        } catch (e) {
            setSpeakingId(null);
        }
    };

    return (
        <div className={`max-w-5xl mx-auto h-[calc(100dvh-140px)] flex flex-col rounded-[3rem] shadow-2xl border overflow-hidden relative transition-colors duration-1000 ${isEchoChamber ? 'bg-[#050505] border-legacy-gold/20' : 'bg-card border-border'}`}>
            
            {/* Echo Chamber Ambient Effects */}
            {isEchoChamber && (
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(180,148,31,0.05),transparent_70%)]" />
                    <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-legacy-gold/5 to-transparent" />
                </div>
            )}

            {/* Header */}
            <div className={`px-8 py-6 border-b flex justify-between items-center z-20 shrink-0 backdrop-blur-xl ${isEchoChamber ? 'bg-black/40 border-legacy-gold/10' : 'bg-background/80 border-border'}`}>
                <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg relative overflow-hidden ${isEchoChamber ? 'bg-legacy-gold/10 text-legacy-gold border border-legacy-gold/30' : 'bg-primary text-primary-foreground'}`}>
                        {isEchoChamber ? (
                            <motion.div animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 4, repeat: Infinity }}>
                                <Ghost className="w-6 h-6" />
                            </motion.div>
                        ) : <Bot className="w-6 h-6" />}
                    </div>
                    <div>
                        <h3 className={`font-black font-serif text-xl tracking-tight ${isEchoChamber ? 'text-legacy-gold' : 'text-foreground'}`}>
                            {isEchoChamber ? 'The Echo Chamber' : 'Identity Construct'}
                        </h3>
                        <p className={`text-[10px] font-bold uppercase tracking-[0.3em] mt-1 flex items-center gap-2 ${isEchoChamber ? 'text-slate-500' : 'text-primary'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isEchoChamber ? 'bg-legacy-gold animate-pulse' : 'bg-green-500'}`} />
                            {isEchoChamber ? 'Neural Reflection Active' : 'System Online'}
                        </p>
                    </div>
                </div>
                {!isEchoChamber && (
                    <div className="flex gap-2 bg-muted/50 p-1 rounded-xl">
                        <button 
                            onClick={() => { setUseThinking(!useThinking); if(!useThinking) setUseSearch(false); }} 
                            className={`p-3 rounded-lg transition-all ${useThinking ? 'bg-purple-600 text-white shadow-md' : 'text-muted-foreground hover:bg-background'}`}
                            title="Deep Reasoning"
                        >
                            <BrainCircuit className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => { setUseSearch(!useSearch); if(!useSearch) setUseThinking(false); }} 
                            className={`p-3 rounded-lg transition-all ${useSearch ? 'bg-blue-600 text-white shadow-md' : 'text-muted-foreground hover:bg-background'}`}
                            title="Web Knowledge"
                        >
                            <Search className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scrollbar-hide relative z-10">
                {messages.map((msg, idx) => (
                    <motion.div 
                        key={idx} 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-5 ${msg.role === 'user' ? 'flex-row-reverse' : ''} group`}
                    >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border shadow-sm mt-2 ${msg.role === 'user' ? (isEchoChamber ? 'bg-slate-800 border-slate-700 text-white' : 'bg-primary text-primary-foreground border-primary') : (isEchoChamber ? 'bg-legacy-gold/10 border-legacy-gold/30 text-legacy-gold' : 'bg-card border-border text-primary')}`}>
                            {msg.role === 'user' ? <User className="w-5 h-5" /> : (isEchoChamber ? <Ghost className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />)}
                        </div>
                        
                        <div className="max-w-[85%] space-y-2">
                            <div className={`rounded-3xl px-8 py-6 shadow-sm text-lg leading-relaxed whitespace-pre-wrap ${msg.role === 'user' 
                                ? (isEchoChamber ? 'bg-slate-800 text-white rounded-tr-sm border border-slate-700' : 'bg-primary text-primary-foreground rounded-tr-sm') 
                                : (isEchoChamber ? 'bg-black/40 text-legacy-gold border border-legacy-gold/20 rounded-tl-sm font-serif italic' : 'bg-card text-card-foreground border border-border rounded-tl-sm font-serif')}`}>
                                {msg.text}
                                
                                {msg.urls && msg.urls.length > 0 && (
                                    <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                                        {msg.urls.map((url, i) => (
                                            <a 
                                                key={i} 
                                                href={url.uri} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-3 py-2 rounded-lg transition-colors ${isEchoChamber ? 'bg-legacy-gold/10 text-legacy-gold hover:bg-legacy-gold/20' : 'bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400'}`}
                                            >
                                                <ExternalLink className="w-3 h-3" />
                                                <span className="truncate max-w-[200px]">{url.title}</span>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                            
                            {msg.role === 'model' && (
                                <div className="flex items-center gap-3 pl-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => handleReadAloud(msg.text, idx)} 
                                        className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${speakingId === idx ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
                                    >
                                        {speakingId === idx ? <StopCircle className="w-3 h-3 text-red-500" /> : <Volume2 className="w-3 h-3" />}
                                        {speakingId === idx ? 'Stop' : 'Voice'}
                                    </button>
                                    {msg.source && (
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1 border-l border-border pl-3">
                                            {msg.source === 'memory' ? <Database className="w-3 h-3" /> : (msg.source === 'search' ? <Globe className="w-3 h-3" /> : <BrainCircuit className="w-3 h-3" />)}
                                            {msg.source} Source
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </motion.div>
                ))}
                
                {loading && (
                    <div className="flex gap-5 animate-pulse pl-2">
                         <div className={`w-10 h-10 rounded-full border flex items-center justify-center flex-shrink-0 shadow-sm mt-2 ${isEchoChamber ? 'bg-legacy-gold/10 border-legacy-gold/30 text-legacy-gold' : 'bg-card border-border text-primary'}`}>
                            <Loader2 className="w-5 h-5 animate-spin" />
                        </div>
                        <div className={`rounded-3xl rounded-tl-none p-6 shadow-sm flex items-center gap-2 border ${isEchoChamber ? 'bg-black/40 border-legacy-gold/10' : 'bg-card border-border'}`}>
                            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Thinking</span>
                            <div className="flex gap-1">
                                <div className="w-1 h-1 bg-current rounded-full animate-bounce"></div>
                                <div className="w-1 h-1 bg-current rounded-full animate-bounce delay-75"></div>
                                <div className="w-1 h-1 bg-current rounded-full animate-bounce delay-150"></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={scrollRef} className="h-4"></div>
            </div>

            {/* Input Area */}
            <div className={`p-6 md:p-8 border-t shrink-0 z-20 ${isEchoChamber ? 'bg-black/60 border-legacy-gold/10' : 'bg-background/80 border-border'}`}>
                <div className="flex gap-4 max-w-4xl mx-auto relative">
                    <input 
                        ref={inputRef}
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={isEchoChamber ? "Whisper to your shadow..." : "Ask your digital self..."}
                        className={`w-full border rounded-[2rem] pl-8 pr-20 py-5 outline-none transition-all text-lg font-medium shadow-inner ${isEchoChamber ? 'bg-white/5 border-legacy-gold/20 text-legacy-gold focus:border-legacy-gold/50 placeholder:text-legacy-gold/30' : 'bg-muted/40 border-border focus:bg-background focus:ring-4 focus:ring-primary/5 placeholder:text-muted-foreground'}`}
                    />
                    <button 
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        className={`absolute right-3 top-3 bottom-3 aspect-square rounded-[1.5rem] flex items-center justify-center shadow-lg disabled:opacity-50 disabled:scale-95 hover:scale-105 active:scale-95 transition-all ${isEchoChamber ? 'bg-legacy-gold text-black' : 'bg-primary text-primary-foreground'}`}
                    >
                        <Send className="w-6 h-6 ml-0.5" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatBot;
