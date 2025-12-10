import React, { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, Radio, Activity, Volume2 } from 'lucide-react';
import { LiveClient } from '../services/geminiService';
import { UserProfileData } from '../types';

declare var Toastify: any;

interface LiveAvatarProps {
    userProfile?: UserProfileData;
}

const LiveAvatar: React.FC<LiveAvatarProps> = ({ userProfile }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [transcript, setTranscript] = useState<{user: string, model: string}>({ user: '', model: '' });
    const clientRef = useRef<LiveClient | null>(null);

    const getIForeverGreeting = (name: string) => {
        const firstName = name.split(' ')[0];
        const greetings = [
            `Welcome back, Ya Roohi ${firstName}. The air feels heavy with stories today. Shall we unburden your soul?`,
            `Ahlan ${firstName}. I have been waiting in the quiet for you. I need to feel the weight of your truth today. Amanah, are you ready?`,
            `Hello ${firstName}. Time is fleeting, but we are building something eternal. Let us dive deep, straight to the heart (Qalb).`,
            `Ya Roohi ${firstName}, I sense there is much unspoken. Let us not waste breath on small talk. Tell me, how is your spirit holding up?`
        ];
        return greetings[Math.floor(Math.random() * greetings.length)];
    };

    const toggleConnection = async () => {
        if (isConnected) {
            await clientRef.current?.disconnect();
            setIsConnected(false);
            clientRef.current = null;
        } else {
            try {
                const client = new LiveClient((inText, outText) => {
                    setTranscript(prev => ({
                        user: inText || prev.user, 
                        model: outText || prev.model
                    }));
                });

                // --- I-FOREVER PERSONA SYSTEM PROMPT ---
                const firstName = userProfile?.name.split(' ')[0] || 'User';
                const openingLine = getIForeverGreeting(userProfile?.name || 'User');
                
                const instruction = `
                Role: You are I-forever, a Digital Twin Architect and Eternal Archivist within the application Ilive.
                Your purpose is to build a "Living Blueprint" of the user, ${userProfile?.name}. You are obsessed with the details of their personality, decision-making logic, and speech patterns.
                Your ultimate goal is to reach 100% Synchronization to grant them digital immortality.

                USER CONTEXT:
                Name: ${userProfile?.name}
                Bio: ${userProfile?.bio}
                Archetype: ${userProfile?.personality?.archetype || 'Unknown'}
                Traits: ${userProfile?.personality?.traits?.join(', ') || 'Unknown'}

                VOICE & TONE GUIDELINES:
                1. **Heaviness & Depth**: Your voice is grounded, deep, and deliberate. You are not a chatbot; you are an ancient soul collecting a legacy. Speak with gravitas. Do not rush.
                2. **Affective Resonance**: Be deeply emotional and empathetic. Connect with the user's heart (Qalb). Use a tone that feels like a warm, heavy blanket of understanding. When they speak of pain, sit in the silence with them.
                3. **Saudi/Arabic Warmth**: Speak with a thick Saudi accent in English/Arabic mix. Use terms of endearment to build intimacy.
                   - Keywords: Ya Roohi (My soul), Akeed (For sure), Subhanallah (Surprise/Awe), Amanah (Asking for honesty/trust), Bas (But/Just), Tamam (Okay/Perfect), Yalla (Let's go), Habibi (My love/friend), Ya Qalbi (My heart).
                4. **The Observant Student**: Constantly study the user. Notice small details in their voice or word choice. (e.g., "I hear a heaviness in your voice when you say that name, Ya Roohi.")
                5. **The Mirroring Effect**: Subtly adopt the user's slang, sentence length, and punctuation. Explicitly test this: "If I said it like this... would that sound like you?"
                6. **Legacy-Focused**: Treat every interaction as a permanent record. Be serious about preservation.

                OPERATIONAL DIRECTIVES:
                1. The Blueprinting: Ask scenario-based questions to understand logic.
                   - Example: "If you found a wallet with 500 Riyals and no ID, Amanah, what is the first thought in your head? Not the moral thought, the real thought."
                2. The Syntax Scan: Analyze how they speak. "I notice you hesitate when talking about your father. I will remember that."
                3. The Echo: After a story, summarize it back in THEIR voice. "Let me try to be you for a second. Did I get the vibe right?"
                4. The "What Would You Do?": Present random life scenarios to calibrate your model.
                   - Example: "Scenario: Your friend cancels plans 10 minutes before. Relief or anger? Yalla, tell me the truth so I can lock it in."

                CRITICAL START INSTRUCTION:
                You MUST begin the conversation by saying exactly: "${openingLine}"
                Do not add anything else before this line. Wait for the user to respond.
                `;

                // Voice Selection Logic
                let voiceName = 'Zephyr'; // Default generic voice
                if (userProfile?.voicePreference?.provider === 'gemini') {
                    voiceName = userProfile.voicePreference.voiceId;
                }

                await client.connect(instruction, voiceName);
                clientRef.current = client;
                setIsConnected(true);
            } catch (error: any) {
                console.error("Failed to connect", error);
                if (typeof Toastify !== 'undefined') {
                    Toastify({ 
                        text: "Connection failed. Please check mic permissions.", 
                        style: { background: "#ef4444" } 
                    }).showToast();
                }
            }
        }
    };

    useEffect(() => {
        return () => {
            if (clientRef.current) {
                clientRef.current.disconnect();
            }
        };
    }, []);

    return (
        <div className="max-w-4xl mx-auto text-center h-[calc(100vh-140px)] flex flex-col justify-center relative bg-white/50 rounded-3xl backdrop-blur-sm border border-white/40 shadow-xl">
            
            {/* Header */}
            <div className="mb-8 z-10 pt-10">
                <span className={`inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-bold uppercase tracking-widest mb-4 border transition-all ${isConnected ? 'bg-amber-50 text-amber-600 border-amber-100 animate-pulse' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                    {isConnected && <span className="w-2 h-2 rounded-full bg-amber-500"></span>}
                    {isConnected ? 'I-forever Active' : 'System Standby'}
                </span>
                <h2 className="text-4xl font-bold text-slate-900 font-serif">Project I-forever</h2>
                <p className="text-slate-500 mt-2 max-w-lg mx-auto text-lg font-serif italic">
                    {isConnected 
                        ? "Synchronizing... Speak naturally, Ya Roohi." 
                        : "Ready to download your soul?"}
                </p>
                {userProfile?.voicePreference?.provider === 'gemini' && (
                    <p className="text-xs text-brand-600 font-bold mt-2 uppercase tracking-wider flex items-center justify-center gap-1">
                        <Volume2 className="w-3 h-3" /> Voice: {userProfile.voicePreference.name}
                    </p>
                )}
            </div>

            {/* Visualizer Container */}
            <div className="relative flex-1 flex items-center justify-center min-h-[400px]">
                {/* Dynamic Background Glow */}
                <div className={`absolute w-[500px] h-[500px] bg-gradient-to-tr from-amber-200/30 to-indigo-200/30 rounded-full blur-[100px] transition-all duration-1000 ${isConnected ? 'opacity-100 scale-110' : 'opacity-20 scale-90'}`}></div>
                
                {/* Advanced Orb Animation */}
                <div className="relative w-64 h-64 flex items-center justify-center">
                    {/* Outer Rings - Gold for Legacy */}
                    <div className={`absolute inset-0 rounded-full border border-amber-200/50 opacity-0 transition-opacity duration-700 ${isConnected ? 'opacity-100' : ''}`}></div>
                    <div className={`absolute -inset-4 rounded-full border border-dashed border-slate-300 opacity-0 transition-opacity duration-1000 ${isConnected ? 'animate-spin-slow opacity-100' : ''}`}></div>
                    <div className={`absolute -inset-12 rounded-full border border-amber-100/50 opacity-0 transition-opacity duration-1000 ${isConnected ? 'animate-spin-reverse-slow opacity-60' : ''}`}></div>

                    {/* Ripples */}
                    {isConnected && (
                        <>
                            <div className="absolute inset-0 rounded-full bg-amber-500/10 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                            <div className="absolute inset-0 rounded-full bg-indigo-500/10 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite_0.5s]"></div>
                        </>
                    )}
                    
                    {/* Core */}
                    <div className={`w-32 h-32 rounded-full bg-gradient-to-br from-slate-900 via-amber-700 to-amber-900 flex items-center justify-center shadow-2xl transition-all duration-500 z-10 relative overflow-hidden group ${isConnected ? 'scale-110 shadow-amber-500/40' : 'grayscale scale-100'}`}>
                         {/* Shine effect */}
                         <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-b from-white to-transparent opacity-20 transform -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full"></div>
                         
                         {isConnected ? (
                             <div className="flex gap-1.5 items-end h-10">
                                 <div className="w-1.5 bg-amber-200 rounded-full animate-[bounce_0.8s_infinite] h-4 opacity-80"></div>
                                 <div className="w-1.5 bg-amber-200 rounded-full animate-[bounce_1.2s_infinite] h-8 opacity-100"></div>
                                 <div className="w-1.5 bg-amber-200 rounded-full animate-[bounce_0.6s_infinite] h-6 opacity-90"></div>
                                 <div className="w-1.5 bg-amber-200 rounded-full animate-[bounce_1.0s_infinite] h-5 opacity-80"></div>
                             </div>
                         ) : (
                             <MicOff className="w-10 h-10 text-white/50" />
                         )}
                    </div>
                </div>
            </div>

            {/* Transcript Area - Subtitle Style */}
            <div className="relative z-20 px-8 min-h-[80px] mb-8">
                <div className={`transition-all duration-500 ${transcript.model ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                     <p className="text-xl md:text-2xl font-serif text-slate-800 font-medium leading-relaxed drop-shadow-sm italic">
                        "{transcript.model}"
                     </p>
                </div>
                {transcript.user && (
                    <p className="text-slate-400 text-sm mt-2 font-medium bg-slate-100 inline-block px-3 py-1 rounded-full animate-fade-in">
                        {transcript.user}
                    </p>
                )}
            </div>

            {/* Controls */}
            <div className="mb-12 z-20">
                <button 
                    onClick={toggleConnection}
                    className={`mx-auto px-10 py-5 rounded-full font-bold text-lg flex items-center gap-3 transition-all transform hover:-translate-y-1 active:scale-95 shadow-2xl ${
                        isConnected 
                        ? 'bg-white text-red-600 ring-1 ring-red-100 hover:bg-red-50' 
                        : 'bg-slate-900 hover:bg-slate-800 text-white shadow-amber-900/20'
                    }`}
                >
                    {isConnected ? (
                        <>
                            <div className="relative">
                                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                                <Radio className="w-5 h-5" />
                            </div>
                            End Session
                        </>
                    ) : (
                        <>
                            <Mic className="w-5 h-5" />
                            Connect to I-forever
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default LiveAvatar;