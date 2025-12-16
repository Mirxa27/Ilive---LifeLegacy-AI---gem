import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Search, BrainCircuit, Volume2, StopCircle, Sparkles, AlertCircle } from 'lucide-react';
import { sendMessageToAvatar, searchWorldInfo, generateSpeech, playPCMData } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService, { JournalService } from '../services/storageService';
import { UserProfileData } from '../types';

interface ChatBotProps {
    userProfile?: UserProfileData;
}

const ChatBot: React.FC<ChatBotProps> = ({ userProfile }) => {
    const [messages, setMessages] = useState<Array<{role: 'user' | 'model', text: string, urls?: any[]}>>([
        { role: 'model', text: "Hello. I am your Wisdom Keeper. Ask me anything, or let me help you research topics for your legacy." }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [useSearch, setUseSearch] = useState(false);
    const [useThinking, setUseThinking] = useState(false);
    const [speakingId, setSpeakingId] = useState<number | null>(null);
    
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
            audioSourceRef.current.stop();
            audioSourceRef.current = null;
        }
        if (htmlAudioRef.current) {
            htmlAudioRef.current.pause();
            htmlAudioRef.current = null;
        }
        setSpeakingId(null);
    };

    const handleSend = async () => {
        if (!input.trim()) return;
        const userMsg = input;
        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setLoading(true);

        try {
            let responseText = '';
            let urls: any[] = [];

            if (useSearch) {
                const result = await searchWorldInfo(userMsg);
                responseText = result.text;
                urls = result.urls;
            } else {
                const history = messages.map(m => ({
                    role: m.role,
                    parts: [{ text: m.text }]
                }));
                
                const recentEntries = JournalService.getAll().slice(0, 5).map(e => `[Date: ${e.date}] ${e.title}: ${e.content}`).join('\n');
                const familyContext = StorageService.Family.getAll().map(f => `${f.name} (${f.relation})`).join(', ');

                let instruction = "You are the digital avatar of the user, created to preserve their legacy.";
                if (userProfile) {
                    instruction = `You are the Wisdom Keeper for ${userProfile.name}.
                    Archetype: "${userProfile.personality?.archetype || 'User'}".
                    Bio: ${userProfile.bio}.
                    Traits: ${userProfile.personality?.traits.join(', ')}.
                    
                    CONTEXT:
                    Family: ${familyContext || 'None'}
                    Memories:
                    ${recentEntries || 'None'}

                    Goal: Help document their life. Be empathetic and authentic.`;
                }

                responseText = await sendMessageToAvatar(history, userMsg, useThinking, instruction);
            }

            setMessages(prev => [...prev, { role: 'model', text: responseText, urls }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'model', text: "I apologize, I encountered an issue processing that request." }]);
        } finally {
            setLoading(false);
        }
    };

    const handleReadAloud = async (text: string, index: number) => {
        if (speakingId === index) {
            stopAudio();
            return;
        }
        stopAudio();

        try {
            setSpeakingId(index);
            const speechText = text.length > 500 ? text.substring(0, 500) + "..." : text;
            const pref = userProfile?.voicePreference;
            
            if (pref?.provider === 'elevenlabs' && elevenKey) {
                const blob = await ElevenLabsService.textToSpeech(elevenKey, pref.voiceId, speechText);
                const audio = ElevenLabsService.playAudio(blob);
                htmlAudioRef.current = audio;
                audio.onended = () => setSpeakingId(null);
            } else {
                 const voice = pref?.provider === 'gemini' ? pref.voiceId : undefined;
                 const audioData = await generateSpeech(speechText, voice);
                 const source = await playPCMData(audioData);
                 audioSourceRef.current = source;
                 source.onended = () => setSpeakingId(null);
            }
        } catch (e) {
            console.error("TTS Error", e);
            setSpeakingId(null);
        }
    };

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-card rounded-3xl shadow-card border border-border overflow-hidden relative">
            
            {/* Header */}
            <div className="bg-background/80 backdrop-blur-xl px-6 py-4 border-b border-border flex justify-between items-center sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-md ring-2 ring-border">
                        <Bot className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-foreground font-serif text-lg leading-none">Wisdom Keeper</h3>
                        <p className="text-xs text-muted-foreground font-medium mt-1">Legacy of {userProfile?.name.split(' ')[0]}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={() => { setUseThinking(!useThinking); if(!useThinking) setUseSearch(false); }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all border ${useThinking ? 'bg-purple-600 text-white border-purple-600 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}
                        title="Enables Gemini 3 Pro reasoning"
                    >
                        <BrainCircuit className="w-3 h-3" />
                        Thinking
                    </button>
                    <button 
                        onClick={() => { setUseSearch(!useSearch); if(!useSearch) setUseThinking(false); }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all border ${useSearch ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'}`}
                    >
                        <Search className="w-3 h-3" />
                        Search
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-muted/20">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-slide-up group`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm mt-2 border border-border ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card text-legacy-gold'}`}>
                            {msg.role === 'user' ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                        </div>
                        <div className={`max-w-[80%] relative transition-all`}>
                            <div className={`rounded-2xl px-6 py-4 shadow-sm ${
                                msg.role === 'user' 
                                ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                                : 'bg-card text-card-foreground border border-border rounded-tl-sm font-serif text-lg leading-loose'
                            }`}>
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>
                            
                            {msg.urls && msg.urls.length > 0 && (
                                <div className="mt-3 bg-card p-3 rounded-xl border border-border shadow-sm text-left">
                                    <p className="text-[10px] uppercase font-bold text-muted-foreground mb-2 flex items-center gap-1">
                                        <Search className="w-3 h-3" />
                                        Sources Verified
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {msg.urls.map((u, i) => (
                                            <a key={i} href={u.uri} target="_blank" className="text-xs bg-muted text-blue-500 px-3 py-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors truncate max-w-full block border border-border font-medium">
                                                {u.title}
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {msg.role === 'model' && (
                                <div className="absolute -bottom-8 left-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 pt-2">
                                    <button 
                                        onClick={() => handleReadAloud(msg.text, idx)}
                                        className={`flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition-colors ${elevenKey ? 'text-purple-600 hover:text-purple-700' : 'text-muted-foreground hover:text-foreground'}`}
                                    >
                                        {speakingId === idx ? <StopCircle className="w-3 h-3 text-red-500" /> : <Volume2 className="w-3 h-3" />}
                                        {speakingId === idx ? 'Stop' : 'Listen'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                
                {/* Thinking Indicator */}
                {loading && (
                    <div className="flex gap-4 animate-fade-in">
                         <div className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center flex-shrink-0 text-legacy-gold shadow-sm mt-2">
                            <Sparkles className="w-3 h-3" />
                        </div>
                        <div className="bg-card border border-border rounded-2xl rounded-tl-sm p-4 shadow-sm flex items-center gap-3">
                            <div className="flex gap-1.5">
                                <div className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"></div>
                                <div className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce delay-75"></div>
                                <div className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce delay-150"></div>
                            </div>
                            {useThinking && <span className="text-[10px] text-purple-500 font-bold uppercase tracking-wider animate-pulse ml-2">Reasoning</span>}
                        </div>
                    </div>
                )}
                <div ref={scrollRef}></div>
            </div>

            {/* Input Area */}
            <div className="p-6 bg-card border-t border-border z-20">
                <div className="flex gap-3 max-w-3xl mx-auto relative group">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={useThinking ? "Ask a complex question..." : "Ask your Wisdom Keeper..."}
                        className={`w-full bg-muted/50 border border-border rounded-2xl pl-6 pr-16 py-4 outline-none transition-all shadow-inner focus:bg-background focus:shadow-lg focus:ring-1 ${useThinking ? 'focus:ring-purple-500/50' : 'focus:ring-primary/20'}`}
                    />
                    <button 
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        className={`absolute right-2 top-2 bottom-2 aspect-square rounded-xl transition-all disabled:opacity-50 disabled:scale-95 flex items-center justify-center shadow-md hover:shadow-lg ${useThinking ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'bg-primary hover:bg-primary/90 text-primary-foreground'}`}
                    >
                        {useThinking ? <BrainCircuit className="w-5 h-5" /> : <Send className="w-5 h-5" />}
                    </button>
                </div>
                <div className="flex justify-center mt-3 gap-6">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1 font-medium uppercase tracking-wider">
                        <Sparkles className="w-3 h-3" /> Powered by Gemini
                        {userProfile?.voicePreference && (
                            <span className={`flex items-center gap-1 ml-3 border-l border-border pl-3 ${userProfile.voicePreference.provider === 'elevenlabs' ? 'text-purple-400' : 'text-blue-400'}`}>
                                <Volume2 className="w-3 h-3"/> Voice: {userProfile.voicePreference.name}
                            </span>
                        )}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ChatBot;