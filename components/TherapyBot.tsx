
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, HeartHandshake, Sparkles, BrainCircuit, Coffee, Sun, CloudRain, Wind, BookHeart, Pause, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { sendMessageToAvatar } from '../services/geminiService';
import { UserProfileData } from '../types';

interface TherapyBotProps {
    userProfile?: UserProfileData;
}

const TherapyBot: React.FC<TherapyBotProps> = ({ userProfile }) => {
    const [messages, setMessages] = useState<Array<{role: 'user' | 'model', text: string}>>([
        { role: 'model', text: `Hi ${userProfile?.name.split(' ')[0] || 'Friend'}. Welcome to your Sanctuary. I'm here to listen without judgment. How is your heart feeling today?` }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [breathingMode, setBreathingMode] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    const handleSend = async (textOverride?: string) => {
        const userMsg = textOverride || input;
        if (!userMsg.trim()) return;

        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setLoading(true);

        try {
            const history = messages.map(m => ({
                role: m.role,
                parts: [{ text: m.text }]
            }));
            
            const instruction = `
            You are "Sanctuary", a compassionate AI companion.
            GOAL: Provide emotional grounding and validation.
            USER: ${userProfile?.name || 'Friend'}.
            TONE: Warm, slow, poetic, soothing.
            STYLE: Short, gentle paragraphs. Use metaphors of nature (tides, wind, roots).
            CRITICAL: If the user seems overwhelmed, suggest they try the "Breathing Mode".
            `;

            const responseText = await sendMessageToAvatar(history, userMsg, false, instruction);
            setMessages(prev => [...prev, { role: 'model', text: responseText }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting right now, but I'm still here with you. Please try again in a moment." }]);
        } finally {
            setLoading(false);
        }
    };

    const QuickAction = ({ icon: Icon, label, prompt }: { icon: any, label: string, prompt: string }) => (
        <button 
            onClick={() => handleSend(prompt)}
            className="flex items-center gap-2 px-5 py-3 bg-white/50 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-stone-200 dark:border-white/10 rounded-2xl text-xs font-bold text-stone-600 dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
        >
            <Icon className="w-4 h-4" />
            {label}
        </button>
    );

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-160px)] flex flex-col bg-[#FDFCF8] dark:bg-[#0c0a09] rounded-[3rem] shadow-2xl border border-stone-200 dark:border-white/5 overflow-hidden relative group">
            
            {/* Ambient Background */}
            <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
                <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-amber-200/20 dark:bg-amber-900/10 rounded-full blur-[120px] animate-pulse-slow"></div>
                <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-rose-200/20 dark:bg-rose-900/10 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
            </div>

            {/* Header */}
            <div className="px-8 py-6 border-b border-stone-100 dark:border-white/5 flex justify-between items-center sticky top-0 z-20 backdrop-blur-sm">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-rose-50 dark:from-amber-900/40 dark:to-rose-900/20 flex items-center justify-center text-amber-600 dark:text-amber-200 shadow-inner">
                        <BookHeart className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-stone-800 dark:text-stone-100 font-serif text-xl leading-none">Sanctuary</h3>
                        <p className="text-[10px] text-stone-500 font-bold mt-1 uppercase tracking-[0.2em]">Mindful Presence</p>
                    </div>
                </div>
                <button 
                    onClick={() => setBreathingMode(!breathingMode)}
                    className={`px-5 py-2.5 rounded-full border flex items-center gap-2 transition-all ${breathingMode ? 'bg-amber-100 border-amber-200 text-amber-700' : 'bg-white/50 border-stone-200 text-stone-500 hover:border-amber-300'}`}
                >
                    {breathingMode ? <Pause className="w-4 h-4" /> : <Wind className="w-4 h-4" />}
                    <span className="text-xs font-bold uppercase tracking-wider">{breathingMode ? 'End Breath' : 'Breathe'}</span>
                </button>
            </div>

            {/* Breathing Mode Visualizer */}
            <AnimatePresence>
                {breathingMode && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 bg-stone-50/95 dark:bg-stone-950/95 backdrop-blur-xl flex flex-col items-center justify-center"
                    >
                        <div className="relative">
                            <motion.div 
                                animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0.2, 0.5] }}
                                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                                className="absolute inset-0 bg-amber-300 rounded-full blur-[60px]"
                            />
                            <motion.div 
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                                className="w-64 h-64 rounded-full bg-gradient-to-b from-amber-100 to-white dark:from-amber-900 dark:to-stone-800 shadow-[0_0_50px_rgba(251,191,36,0.2)] flex items-center justify-center border border-white/20"
                            >
                                <span className="font-serif italic text-stone-400 text-lg">Inhale... Exhale...</span>
                            </motion.div>
                        </div>
                        <p className="mt-12 text-stone-500 font-medium text-sm">Sync your breath with the light.</p>
                        <button onClick={() => setBreathingMode(false)} className="mt-8 px-8 py-3 bg-white border border-stone-200 rounded-full shadow-lg hover:scale-105 transition-transform text-stone-600 font-bold text-xs uppercase tracking-widest">Return to Chat</button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide relative z-10">
                {messages.map((msg, idx) => (
                    <motion.div 
                        key={idx} 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className={`flex gap-5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm mt-2 border ${msg.role === 'user' ? 'bg-stone-800 text-white border-stone-700' : 'bg-white text-amber-500 border-amber-100'}`}>
                            {msg.role === 'user' ? <User className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                        </div>
                        <div className={`max-w-[85%] rounded-[2rem] px-8 py-6 shadow-sm text-lg leading-loose ${
                            msg.role === 'user' 
                            ? 'bg-stone-800 text-stone-50 rounded-tr-sm' 
                            : 'bg-white dark:bg-white/5 text-stone-700 dark:text-stone-300 border border-stone-100 dark:border-white/5 rounded-tl-sm font-serif'
                        }`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </motion.div>
                ))}
                
                {loading && (
                    <div className="flex gap-5">
                         <div className="w-10 h-10 rounded-full bg-white border border-amber-100 flex items-center justify-center flex-shrink-0 text-amber-500 shadow-sm mt-2">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="bg-white border border-stone-100 rounded-[2rem] rounded-tl-sm px-6 py-5 shadow-sm flex items-center gap-2">
                            <div className="w-2 h-2 bg-amber-300 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-amber-300 rounded-full animate-bounce delay-75"></div>
                            <div className="w-2 h-2 bg-amber-300 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                )}
                <div ref={scrollRef}></div>
            </div>

            {/* Input Area */}
            <div className="p-6 bg-white/50 dark:bg-black/20 border-t border-stone-100 dark:border-white/5 z-20 backdrop-blur-md">
                {/* Quick Prompts */}
                {messages.length < 3 && (
                    <div className="flex gap-3 overflow-x-auto pb-6 scrollbar-hide">
                        <QuickAction icon={Sun} label="Motivation" prompt="I need some motivation today. I'm feeling a bit stuck." />
                        <QuickAction icon={CloudRain} label="Anxiety" prompt="I'm feeling anxious. Can you help me ground myself?" />
                        <QuickAction icon={Wind} label="Venting" prompt="I just need to vent about my day. Can you listen?" />
                        <QuickAction icon={Coffee} label="Reflection" prompt="Help me find something to be grateful for." />
                    </div>
                )}

                <div className="flex gap-3 max-w-3xl mx-auto relative group">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Share what's on your mind..."
                        className="w-full bg-white dark:bg-white/5 border border-stone-200 dark:border-white/10 rounded-[2rem] pl-8 pr-16 py-5 outline-none transition-all shadow-sm focus:shadow-lg focus:ring-4 focus:ring-amber-500/10 placeholder:text-stone-400 text-stone-800 dark:text-stone-200 font-medium"
                    />
                    <button 
                        onClick={() => handleSend()}
                        disabled={loading || !input.trim()}
                        className="absolute right-3 top-3 bottom-3 aspect-square rounded-[1.5rem] transition-all disabled:opacity-50 disabled:scale-95 flex items-center justify-center shadow-lg bg-stone-800 dark:bg-white text-white dark:text-stone-900 hover:scale-105 active:scale-90"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TherapyBot;
