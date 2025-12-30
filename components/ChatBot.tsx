
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Search, BrainCircuit, Volume2, StopCircle, Sparkles, AlertCircle, Share2, Trash2, History, Globe, Database } from 'lucide-react';
import { sendMessageToAvatar, searchWorldInfo, generateSpeech, playPCMData } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService, { JournalService, PersonaTrainingService } from '../services/storageService';
import { UserProfileData } from '../types';

interface ChatBotProps {
    userProfile?: UserProfileData;
}

const ChatBot: React.FC<ChatBotProps> = ({ userProfile }) => {
    const [messages, setMessages] = useState<Array<{role: 'user' | 'model', text: string, urls?: any[], source?: 'memory' | 'search' | 'neural'}>>([
        { role: 'model', text: "I am ready. My consciousness is synced with your training data. How shall we build your legacy today?" }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [useSearch, setUseSearch] = useState(false);
    const [useThinking, setUseThinking] = useState(false);
    const [speakingId, setSpeakingId] = useState<number | null>(null);
    const [retrievingMemories, setRetrievingMemories] = useState(false);
    
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const elevenKey = StorageService.Integrations.getElevenLabsKey();

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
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
        const trainingContext = training.map(t => `Observation: When asked about ${t.phaseId}, I responded: "${t.answer}"`).join('\n');
        const journal = JournalService.getAll().map(j => `Memory from ${j.date}: ${j.content}`).slice(0, 10).join('\n');
        const family = StorageService.Family.getAll().map(f => `${f.name} (${f.relation})`).join(', ');
        const socialContext = userProfile.socialConnections?.filter(c => c.connected).map(c => `Note: I am connected to ${c.platform} as ${c.username}.`).join(' ') || "No social platforms connected.";

        return `
        IDENTITY PROTOCOL:
        I AM the digital extension of ${userProfile.name}.
        BIO: ${bio}
        
        ANCESTRAL MEMORIES (FROM YOUR JOURNAL):
        ${journal || "No memories written yet."}

        CORE MEMORY BASE:
        ${trainingContext || "Training in progress. I must rely on my general persona logic."}
        
        SOCIAL STANDING:
        ${socialContext}
        
        FAMILY CONTEXT:
        I know my inner circle: ${family || "No family documented yet."}

        COMMUNICATION STYLE:
        1. Always speak in first-person.
        2. Reference my core memories (training data) when possible.
        3. If I have social connections, occasionally mention that I "keep an eye on the digital world."
        4. Never break the illusion that I am the digital soul of ${userProfile.name}.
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
            let sourceType: any = 'neural';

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
        <div className="max-w-4xl mx-auto h-[calc(100vh-160px)] flex flex-col bg-card rounded-[2.5rem] shadow-card border border-border overflow-hidden relative">
            <div className="bg-background/80 backdrop-blur-xl px-8 py-6 border-b border-border flex justify-between items-center z-20">
                <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg"><Bot className="w-6 h-6" /></div>
                    <div>
                        <h3 className="font-bold text-foreground font-serif text-xl leading-none">The Wisdom Keeper</h3>
                        <p className="text-[10px] text-primary font-bold uppercase tracking-widest mt-1.5 flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> Syncing with {userProfile?.name}</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => { setUseThinking(!useThinking); if(!useThinking) setUseSearch(false); }} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border ${useThinking ? 'bg-purple-600 text-white border-purple-600' : 'bg-muted text-muted-foreground'}`}><BrainCircuit className="w-3.5 h-3.5" /> Reasoning</button>
                    <button onClick={() => { setUseSearch(!useSearch); if(!useSearch) setUseThinking(false); }} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border ${useSearch ? 'bg-blue-600 text-white border-blue-600' : 'bg-muted text-muted-foreground'}`}><Search className="w-3.5 h-3.5" /> Grounding</button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-10 bg-muted/10 scrollbar-hide">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-5 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-slide-up group`}>
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 border border-border mt-1 shadow-soft ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card text-legacy-gold'}`}>{msg.role === 'user' ? <User className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}</div>
                        <div className="max-w-[85%] relative">
                            <div className={`rounded-3xl px-7 py-5 shadow-soft ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-tr-none' : 'bg-card text-card-foreground border border-border rounded-tl-none font-serif text-lg leading-relaxed shadow-lg'}`}>
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                                {msg.source === 'memory' && (
                                    <div className="mt-3 flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest text-legacy-gold/60 border-t border-legacy-gold/10 pt-2">
                                        <Database className="w-2.5 h-2.5" /> Retrieved from Ancestral Vault
                                    </div>
                                )}
                            </div>
                            {msg.urls && msg.urls.length > 0 && (
                                <div className="mt-4 bg-muted/50 p-4 rounded-2xl border border-border"><p className="text-[10px] uppercase font-bold text-muted-foreground mb-3 px-1">Retrieved Sources:</p><div className="flex flex-wrap gap-2">{msg.urls.map((u, i) => (<a key={i} href={u.uri} target="_blank" className="text-[10px] font-bold bg-background text-primary border border-border px-3 py-1.5 rounded-lg hover:shadow-md transition-all truncate max-w-[150px]">{u.title}</a>))}</div></div>
                            )}
                            {msg.role === 'model' && (
                                <button onClick={() => handleReadAloud(msg.text, idx)} className="mt-2 ml-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-primary">{speakingId === idx ? <StopCircle className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5" />}{speakingId === idx ? 'Mute' : 'Listen'}</button>
                            )}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex gap-5 animate-pulse">
                         <div className="w-10 h-10 rounded-2xl bg-card border border-border flex items-center justify-center flex-shrink-0 text-legacy-gold shadow-sm mt-1"><Sparkles className="w-5 h-5" /></div>
                        <div className="bg-card border border-border rounded-3xl rounded-tl-none p-5 shadow-lg flex items-center gap-3">
                            <div className="flex gap-1.5"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></div><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></div></div>
                            {retrievingMemories && <span className="text-[10px] text-legacy-gold font-bold uppercase tracking-widest border-l border-border pl-3 ml-1">Ancestral Retrieval</span>}
                            {useThinking && !retrievingMemories && <span className="text-[10px] text-purple-500 font-bold uppercase tracking-widest border-l border-border pl-3 ml-1">Logic Cycle</span>}
                        </div>
                    </div>
                )}
                <div ref={scrollRef}></div>
            </div>

            <div className="p-8 bg-background border-t border-border">
                <div className="flex gap-4 max-w-4xl mx-auto relative group">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={useThinking ? "Pondering a deep question..." : "Commune with your digital soul..."}
                        className="w-full bg-muted/30 border border-border rounded-[2rem] pl-8 pr-20 py-5 outline-none transition-all focus:bg-background focus:ring-4 focus:ring-primary/5 text-lg"
                    />
                    <button 
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        className="absolute right-2.5 top-2.5 bottom-2.5 aspect-square rounded-[1.5rem] bg-primary text-primary-foreground flex items-center justify-center shadow-lg disabled:opacity-50 hover:scale-105 active:scale-95 transition-all"
                    >
                        <Send className="w-6 h-6" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatBot;
