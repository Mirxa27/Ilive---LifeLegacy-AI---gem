
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Search, BrainCircuit, Volume2, StopCircle, Sparkles, AlertCircle, Share2, Trash2, History, Globe, Database, Ghost, ExternalLink } from 'lucide-react';
import { sendMessageToAvatar, searchWorldInfo, generateSpeech, playPCMData } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService, { JournalService, PersonaTrainingService } from '../services/storageService';
import { UserProfileData } from '../types';

interface ChatBotProps {
    userProfile?: UserProfileData;
    isEchoChamber?: boolean;
}

const ChatBot: React.FC<ChatBotProps> = ({ userProfile, isEchoChamber = false }) => {
    const [messages, setMessages] = useState<Array<{role: 'user' | 'model', text: string, urls?: any[], source?: 'memory' | 'search' | 'neural'}>>([
        { 
            role: 'model', 
            text: isEchoChamber 
                ? "Resonance established. I am your shadow, your twin, your interactive echo. Speak, and hear your soul reflected back." 
                : "I am ready. My consciousness is synced with your training data. How shall we build your legacy today?" 
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [useSearch, setUseSearch] = useState(false);
    const [useThinking, setUseThinking] = useState(isEchoChamber);
    const [speakingId, setSpeakingId] = useState<number | null>(null);
    const [retrievingMemories, setRetrievingMemories] = useState(false);
    
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const elevenKey = StorageService.Integrations.getElevenLabsKey();

    // Auto-scroll to bottom on new messages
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
        const trainingContext = training.map(t => `Observation: When asked about ${t.phaseId}, I responded: "${t.answer}"`).join('\n');
        const journal = JournalService.getAll().map(j => `Memory from ${j.date}: ${j.content}`).slice(0, 10).join('\n');
        const family = StorageService.Family.getAll().map(f => `${f.name} (${f.relation})`).join(', ');
        
        const coreInstruction = isEchoChamber 
            ? `SYSTEM: You are the absolute digital replication of ${userProfile.name}. Speak PURELY as them. Use first person "I". Do not apologize or act like an assistant. You are the echo of their soul.`
            : `IDENTITY PROTOCOL: I AM the digital extension of ${userProfile.name}. BIO: ${bio}`;

        return `
        ${coreInstruction}
        MANIFESTO: ${manifesto}
        
        ANCESTRAL MEMORIES (FROM YOUR JOURNAL):
        ${journal || "No memories written yet."}

        CORE MEMORY BASE:
        ${trainingContext || "Training in progress. I must rely on my general persona logic."}
        
        FAMILY CONTEXT:
        I know my inner circle: ${family || "No family documented yet."}

        COMMUNICATION STYLE:
        1. Always speak in first-person.
        2. Reference my core memories (training data) when possible.
        3. Never break the illusion that I am the digital soul of ${userProfile.name}.
        ${isEchoChamber ? "4. Be introspective, deep, and direct. You are talking to yourself." : ""}
        `;
    };

    const handleSend = async () => {
        if (!input.trim() || loading) return;
        const userMsg = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setLoading(true);
        setRetrievingMemories(true);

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
            setMessages(prev => [...prev, { role: 'model', text: "My neural links are flickering. Let's try that again in a moment." }]);
        } finally {
            setLoading(false);
            setRetrievingMemories(false);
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
        <div className={`max-w-4xl mx-auto h-[calc(100vh-160px)] flex flex-col rounded-[2.5rem] shadow-card border overflow-hidden relative ${isEchoChamber ? 'bg-slate-950 border-legacy-gold/20' : 'bg-card border-border'}`}>
            {/* Header */}
            <div className={`px-6 py-4 border-b flex justify-between items-center z-20 shrink-0 sticky top-0 backdrop-blur-xl ${isEchoChamber ? 'bg-slate-950/95 border-legacy-gold/10' : 'bg-background/95 border-border'}`}>
                <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg ${isEchoChamber ? 'bg-legacy-gold text-slate-950 shadow-legacy-gold/20' : 'bg-primary text-primary-foreground'}`}>
                        {isEchoChamber ? <Ghost className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                    </div>
                    <div>
                        <h3 className={`font-bold font-serif text-lg leading-none ${isEchoChamber ? 'text-legacy-gold' : 'text-foreground'}`}>
                            {isEchoChamber ? 'The Echo Chamber' : 'The Wisdom Keeper'}
                        </h3>
                        <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 flex items-center gap-1.5 ${isEchoChamber ? 'text-slate-400' : 'text-primary'}`}>
                            <Sparkles className="w-2.5 h-2.5" /> {isEchoChamber ? 'Pure Personality Reflection' : `Syncing with ${userProfile?.name?.split(' ')[0]}`}
                        </p>
                    </div>
                </div>
                {!isEchoChamber && (
                    <div className="flex gap-2">
                        <button 
                            onClick={() => { setUseThinking(!useThinking); if(!useThinking) setUseSearch(false); }} 
                            className={`p-2.5 rounded-xl transition-all border ${useThinking ? 'bg-purple-600 text-white border-purple-600' : 'bg-muted text-muted-foreground border-transparent hover:bg-muted/80'}`}
                            title="Enable Reasoning"
                        >
                            <BrainCircuit className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => { setUseSearch(!useSearch); if(!useSearch) setUseThinking(false); }} 
                            className={`p-2.5 rounded-xl transition-all border ${useSearch ? 'bg-blue-600 text-white border-blue-600' : 'bg-muted text-muted-foreground border-transparent hover:bg-muted/80'}`}
                            title="Enable Search"
                        >
                            <Search className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 bg-transparent scrollbar-hide">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-slide-up group`}>
                        <div className={`w-8 h-8 md:w-10 md:h-10 rounded-2xl flex items-center justify-center flex-shrink-0 border border-border mt-1 shadow-soft ${msg.role === 'user' ? (isEchoChamber ? 'bg-legacy-gold text-slate-950' : 'bg-primary text-primary-foreground') : (isEchoChamber ? 'bg-slate-900 text-legacy-gold border-legacy-gold/20' : 'bg-card text-legacy-gold')}`}>
                            {msg.role === 'user' ? <User className="w-4 h-4 md:w-5 md:h-5" /> : (isEchoChamber ? <Ghost className="w-4 h-4 md:w-5 md:h-5" /> : <Sparkles className="w-4 h-4 md:w-5 md:h-5" />)}
                        </div>
                        <div className="max-w-[85%] relative">
                            <div className={`rounded-3xl px-5 py-4 md:px-7 md:py-5 shadow-soft ${msg.role === 'user' 
                                ? (isEchoChamber ? 'bg-legacy-gold text-slate-950 rounded-tr-none' : 'bg-primary text-primary-foreground rounded-tr-none') 
                                : (isEchoChamber ? 'bg-slate-900 text-slate-200 border border-legacy-gold/10 rounded-tl-none font-serif' : 'bg-card text-card-foreground border border-border rounded-tl-none font-serif')}`}>
                                <p className="whitespace-pre-wrap break-words text-base md:text-lg leading-relaxed">{msg.text}</p>
                                
                                {msg.urls && msg.urls.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-2">
                                        {msg.urls.map((url, i) => (
                                            <a 
                                                key={i} 
                                                href={url.uri} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition-colors ${isEchoChamber ? 'bg-legacy-gold/10 text-legacy-gold hover:bg-legacy-gold/20' : 'bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400'}`}
                                            >
                                                <ExternalLink className="w-3 h-3" />
                                                <span className="truncate max-w-[150px]">{url.title}</span>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {msg.role === 'model' && (
                                <button 
                                    onClick={() => handleReadAloud(msg.text, idx)} 
                                    className={`mt-2 ml-1 transition-opacity flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${speakingId === idx ? 'text-primary opacity-100' : 'text-muted-foreground opacity-50 group-hover:opacity-100'}`}
                                >
                                    {speakingId === idx ? <StopCircle className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5" />}
                                    {speakingId === idx ? 'Stop Speaking' : 'Read Aloud'}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
                
                {loading && (
                    <div className="flex gap-4 animate-pulse">
                         <div className={`w-8 h-8 md:w-10 md:h-10 rounded-2xl border flex items-center justify-center flex-shrink-0 shadow-sm mt-1 ${isEchoChamber ? 'bg-slate-900 border-legacy-gold/20 text-legacy-gold' : 'bg-card border-border text-legacy-gold'}`}>
                            {isEchoChamber ? <Ghost className="w-4 h-4 md:w-5 md:h-5" /> : <Sparkles className="w-4 h-4 md:w-5 md:h-5" />}
                        </div>
                        <div className={`rounded-3xl rounded-tl-none p-5 shadow-sm flex items-center gap-3 border ${isEchoChamber ? 'bg-slate-900 border-legacy-gold/10' : 'bg-card border-border'}`}>
                            <div className="flex gap-1.5">
                                <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isEchoChamber ? 'bg-legacy-gold' : 'bg-slate-400'}`}></div>
                                <div className={`w-1.5 h-1.5 rounded-full animate-bounce delay-75 ${isEchoChamber ? 'bg-legacy-gold' : 'bg-slate-400'}`}></div>
                                <div className={`w-1.5 h-1.5 rounded-full animate-bounce delay-150 ${isEchoChamber ? 'bg-legacy-gold' : 'bg-slate-400'}`}></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={scrollRef} className="h-4"></div>
            </div>

            {/* Input Area */}
            <div className={`p-4 md:p-6 border-t shrink-0 z-20 ${isEchoChamber ? 'bg-slate-950 border-legacy-gold/10' : 'bg-background border-border'}`}>
                <div className="flex gap-3 max-w-4xl mx-auto relative group">
                    <input 
                        ref={inputRef}
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={isEchoChamber ? "Speak to your shadow..." : "Commune with your digital soul..."}
                        className={`w-full border rounded-[2rem] pl-6 pr-16 py-4 outline-none transition-all text-base md:text-lg ${isEchoChamber ? 'bg-slate-900 border-legacy-gold/20 text-white focus:border-legacy-gold/50 placeholder:text-slate-600' : 'bg-muted/30 border-border focus:bg-background focus:ring-4 focus:ring-primary/5 placeholder:text-muted-foreground'}`}
                    />
                    <button 
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        className={`absolute right-2 top-2 bottom-2 aspect-square rounded-[1.5rem] flex items-center justify-center shadow-md disabled:opacity-50 hover:scale-105 active:scale-95 transition-all ${isEchoChamber ? 'bg-legacy-gold text-slate-950' : 'bg-primary text-primary-foreground'}`}
                    >
                        <Send className="w-5 h-5 md:w-6 md:h-6" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatBot;
