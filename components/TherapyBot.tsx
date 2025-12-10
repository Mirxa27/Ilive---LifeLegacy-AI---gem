import React, { useState, useRef, useEffect } from 'react';
import { Send, User, HeartHandshake, Sparkles, BrainCircuit, Coffee, Sun, CloudRain, Wind } from 'lucide-react';
import { sendMessageToAvatar } from '../services/geminiService';
import { UserProfileData } from '../types';

interface TherapyBotProps {
    userProfile?: UserProfileData;
}

const TherapyBot: React.FC<TherapyBotProps> = ({ userProfile }) => {
    const [messages, setMessages] = useState<Array<{role: 'user' | 'model', text: string}>>([
        { role: 'model', text: `Hi ${userProfile?.name.split(' ')[0] || 'there'}. I'm your mindful companion. This is a safe space for you to reflect, vent, or just breathe. How are you feeling right now?` }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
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
            
            // Therapy-Specific Persona
            const instruction = `
            You are a compassionate, empathetic AI therapist assistant named "Mindful Companion".
            Your goal is to provide emotional support, active listening, and gentle guidance for personal growth.
            
            USER CONTEXT:
            Name: ${userProfile?.name || 'Friend'}
            Bio: ${userProfile?.bio || 'Unknown'}
            
            GUIDELINES:
            1. Be warm, non-judgmental, and patient.
            2. Use validating language (e.g., "It sounds like you're feeling...", "That must be difficult").
            3. Ask open-ended questions to help the user explore their feelings.
            4. Offer brief mindfulness techniques or reframing perspectives if appropriate.
            5. IMPORTANT: You are NOT a licensed professional. If the user expresses self-harm or severe crisis, gently suggest seeking professional help.
            6. Keep responses concise but meaningful.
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
            className="flex items-center gap-2 px-4 py-2 bg-white/70 hover:bg-white border border-teal-100 rounded-full text-xs font-bold text-teal-700 transition-all shadow-sm hover:shadow-md hover:scale-105 active:scale-95"
        >
            <Icon className="w-3.5 h-3.5" />
            {label}
        </button>
    );

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-gradient-to-br from-teal-50/50 via-white to-sky-50/50 rounded-3xl shadow-card border border-teal-50 overflow-hidden relative">
            
            {/* Ambient Background Elements */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-teal-100/30 rounded-full blur-3xl pointer-events-none mix-blend-multiply"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-sky-100/30 rounded-full blur-3xl pointer-events-none mix-blend-multiply"></div>

            {/* Header */}
            <div className="bg-white/80 backdrop-blur-md px-6 py-4 border-b border-teal-50 flex justify-between items-center sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-teal-500/20">
                        <HeartHandshake className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800 font-serif text-lg leading-none">Mindful Companion</h3>
                        <p className="text-xs text-slate-500 font-medium mt-1">Your Safe Space</p>
                    </div>
                </div>
                <div className="bg-white/50 px-3 py-1.5 rounded-full border border-teal-100 flex items-center gap-2 backdrop-blur-sm">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                    <span className="text-xs font-bold text-teal-700 uppercase tracking-wide">Listening</span>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-slide-up`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm mt-1 border-2 border-white ${msg.role === 'user' ? 'bg-teal-800 text-white' : 'bg-white text-teal-500'}`}>
                            {msg.role === 'user' ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                        </div>
                        <div className={`max-w-[85%] rounded-2xl px-6 py-4 shadow-soft text-lg leading-relaxed ${
                            msg.role === 'user' 
                            ? 'bg-teal-800 text-white rounded-tr-sm' 
                            : 'bg-white/90 backdrop-blur-sm text-slate-700 border border-teal-50 rounded-tl-sm font-serif'
                        }`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                ))}
                
                {loading && (
                    <div className="flex gap-4 animate-fade-in">
                         <div className="w-8 h-8 rounded-full bg-white border-2 border-teal-50 flex items-center justify-center flex-shrink-0 text-teal-500 shadow-sm mt-1">
                            <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="bg-white/80 border border-teal-50 rounded-2xl rounded-tl-sm p-4 shadow-sm flex items-center gap-2">
                            <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-bounce"></div>
                            <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-bounce delay-75"></div>
                            <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                )}
                <div ref={scrollRef}></div>
            </div>

            {/* Input Area */}
            <div className="p-6 bg-white/60 backdrop-blur-xl border-t border-teal-50 z-20">
                {/* Quick Prompts */}
                {messages.length < 3 && (
                    <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide mb-2">
                        <QuickAction icon={Sun} label="Motivation" prompt="I need some motivation today. I'm feeling a bit stuck." />
                        <QuickAction icon={CloudRain} label="Anxiety" prompt="I'm feeling anxious and overwhelmed. Can you help me ground myself?" />
                        <QuickAction icon={Wind} label="Venting" prompt="I just need to vent about my day. Can you listen?" />
                        <QuickAction icon={Coffee} label="Reflection" prompt="Help me reflect on my day and find something to be grateful for." />
                    </div>
                )}

                <div className="flex gap-3 max-w-3xl mx-auto relative group">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Share what's on your mind..."
                        className="w-full bg-white/80 border border-teal-100 rounded-2xl pl-6 pr-16 py-4 outline-none transition-all shadow-sm focus:bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-300 placeholder:text-slate-400"
                    />
                    <button 
                        onClick={() => handleSend()}
                        disabled={loading || !input.trim()}
                        className="absolute right-2 top-2 bottom-2 aspect-square rounded-xl transition-all disabled:opacity-50 disabled:scale-95 flex items-center justify-center shadow-md bg-teal-600 hover:bg-teal-700 text-white hover:shadow-lg"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TherapyBot;