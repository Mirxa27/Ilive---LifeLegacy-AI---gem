
import React, { useState, useEffect, useRef } from 'react';
import { User, Mic, Video, Image as ImageIcon, MessageSquare, BrainCircuit, Activity, ChevronRight, Zap, Fingerprint, ShieldCheck, ScanFace, Sparkles, Send, X, Check, Lock, Play, Globe, BarChart3, Radio, RefreshCw } from 'lucide-react';
import { UserProfileData, ViewState, TrainingResponse, SocialConnection } from '../types';
import StorageService, { PersonaTrainingService, JournalService } from '../services/storageService';
import { generateSocialPost } from '../services/geminiService';
import AvatarScanner from './AvatarScanner';
import SocialConnector from './SocialConnector';
import { getAutoAvatarConfig, generateAvatarSvg } from '../utils/avatarUtils';

declare var Toastify: any;

interface DigitalSelfProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
    onSave: (profile: UserProfileData) => void;
}

const TRAINING_PHASES = [
    {
        id: 'linguistic',
        title: 'Phase 1: Linguistic & Vocal Fingerprinting',
        desc: 'Capturing cadence, slang, sentence structure, and tone.',
        prompts: [
            { id: 'p1_rant', text: "I want you to type out a rant about something small that annoyed you today (traffic, a rude email, a slow barista). Don't filter it. Use your swear words, your capitalization, your punctuation style. Write it exactly as you would text it to your best friend." },
            { id: 'p1_comfort', text: "Imagine your closest friend just got their heart broken. Write exactly what you would say to them to make them feel better. Do you offer solutions? Do you offer hugs? Do you get angry on their behalf? Write the script." },
            { id: 'p1_debate', text: "Pick a controversial opinion you hold (pizza toppings, politics, movies). Write a paragraph defending it against someone who disagrees. Show me how you argue—do you use logic, emotion, or sarcasm?" },
            { id: 'p1_excitement', text: "You just got the best news of your life. Write the announcement post for your private social media. Show me how you express pure joy—do you use emojis? All caps? Understatement?" },
            { id: 'p1_professional', text: "Write an email to a boss or client declining a request. Show me your 'professional voice' so I can see the difference between your work mask and your real self." }
        ]
    },
    {
        id: 'cognitive',
        title: 'Phase 2: Cognitive & Decision-Making',
        desc: 'Capturing logic, bias, risk tolerance, and problem-solving.',
        prompts: [
            { id: 'p2_crisis', text: "You wake up and realize you are late for a flight, your phone is dead, and you can't find your keys. Walk me through your thought process step-by-step. Do you panic? Do you freeze? Do you get hyper-logical? Describe the internal monologue." },
            { id: 'p2_value', text: "You have $10,000 to spend in one hour. You cannot save it or invest it. You must buy things. List exactly what you buy and why. This tells me what you value." },
            { id: 'p2_risk', text: "You are offered a job that pays double your current salary, but you have to move to a country where you know no one and don't speak the language. Do you take it? Explain your reasoning process in detail." },
            { id: 'p2_moral', text: "You find a wallet with $500 and an ID inside. The owner looks wealthy. Do you keep the cash and return the wallet? Keep it all? Return it all? Explain your moral justification." },
            { id: 'p2_learning', text: "You have to learn a complex new skill (like coding or playing piano) in one month. How do you approach it? Do you read books? Watch videos? Get a tutor? Just start doing it and fail? Describe your method." }
        ]
    },
    {
        id: 'emotional',
        title: 'Phase 3: Emotional & Shadow Self',
        desc: 'Capturing triggers, traumas, defense mechanisms, and hidden desires.',
        prompts: [
            { id: 'p3_wound', text: "Describe the last time you felt truly small or insignificant. What triggered it? What was the specific sentence you told yourself in your head when it happened?" },
            { id: 'p3_anger', text: "What is the one specific behavior in other people that makes you go from 0 to 100 in anger instantly? Why does that specific thing bother you so much?" },
            { id: 'p3_envy', text: "Name one person you are jealous of. Not 'inspired' by—jealous of. What do they have that you feel you lack? Be brutally honest." },
            { id: 'p3_shame', text: "What is a mistake you made years ago that you still cringe about when you're trying to fall asleep? Retell the story, but this time, tell me what you wish you had done." },
            { id: 'p3_ego', text: "In what specific way do you secretly think you are better than most people? (e.g., smarter, kinder, harder working). Admit the arrogance." }
        ]
    },
    {
        id: 'relational',
        title: 'Phase 4: Relational & Social Dynamics',
        desc: 'Capturing attachment style, boundaries, and social energy.',
        prompts: [
            { id: 'p4_attraction', text: "Describe your 'type' in a partner, but don't list physical traits. List the dynamic. Do you like to chase? Do you like to be saved? Do you like to be the boss? Describe the energy." },
            { id: 'p4_conflict', text: "You are in a fight with your partner. They stop talking to you. What is your immediate reaction? Do you text them 50 times (anxious)? Do you leave the house (avoidant)? Do you pretend you don't care?" },
            { id: 'p4_boundary', text: "Someone asks you for a favor you don't want to do. Write the exact sentence you use to say 'no.' Or, if you can't say no, explain why you say 'yes.'" },
            { id: 'p4_social', text: "You are at a party. It has been two hours. Are you gaining energy or losing it? Where are you standing in the room? Who are you talking to?" },
            { id: 'p4_trust', text: "How long does it take you to trust a new person? Five minutes? Five years? What is the specific 'test' they have to pass?" }
        ]
    },
    {
        id: 'narrative',
        title: 'Phase 5: Narrative & Worldview',
        desc: 'Capturing your story, philosophy, and future vision.',
        prompts: [
            { id: 'p5_origin', text: "If your childhood was a movie genre, what would it be? (Horror, Comedy, Drama, Indie)? Give me the tagline for the movie of your youth." },
            { id: 'p5_turning', text: "What was the single decision that changed the trajectory of your life the most? Looking back, was it the right choice?" },
            { id: 'p5_deathbed', text: "Fast forward to your 90th birthday. What is the one regret you are terrified of having? What is the one accomplishment you need to have achieved to die happy?" },
            { id: 'p5_god', text: "Describe your relationship with the universe/God/Fate in three words. Is it a friendly relationship, a hostile one, or a non-existent one?" },
            { id: 'p5_success', text: "Finish this sentence: 'I will know I have made it when...'" }
        ]
    },
    {
        id: 'vibe',
        title: 'Phase 6: The "Vibe" & Idiosyncrasies',
        desc: 'Capturing the small details that make a clone feel real.',
        prompts: [
            { id: 'p6_sensory', text: "What are your three favorite textures (e.g., silk sheets, rough wood) and your three most hated sounds (e.g., chewing, styrofoam)? Be specific." },
            { id: 'p6_cultural', text: "List the last 3 songs you listened to, the last book you read, and the last movie you watched. What is the common thread between them?" },
            { id: 'p6_vice', text: "What is your 'bad habit' that you have no intention of quitting? (Smoking, gossip, spending money, staying up late). Defend it to me." },
            { id: 'p6_morning', text: "Walk me through the first 30 minutes of your day. Be honest. Do you scroll? Do you meditate? Do you hit snooze? This sets the rhythm of your clone." },
            { id: 'p6_newme', text: "If you were an AI agent introducing yourself to a stranger, how would you describe your own personality? Would you warn them about anything?" }
        ]
    }
];

const DigitalSelf: React.FC<DigitalSelfProps> = ({ userProfile, onNavigate, onSave }) => {
    const [showScanner, setShowScanner] = useState(false);
    const [showSocial, setShowSocial] = useState(false);
    const [trainingMode, setTrainingMode] = useState<string | null>(null); 
    const [currentPromptIdx, setCurrentPromptIdx] = useState(0);
    const [answer, setAnswer] = useState('');
    const [responses, setResponses] = useState<TrainingResponse[]>([]);
    const [activeMaturityTab, setActiveMaturityTab] = useState<'radar' | 'ghost'>('radar');
    const [ghostPost, setGhostPost] = useState<string>('');
    const [ghostLoading, setGhostLoading] = useState(false);
    const hasAutoGeneratedRef = useRef(false);

    useEffect(() => {
        setResponses(PersonaTrainingService.getAllResponses());
    }, []);

    useEffect(() => {
        if (activeMaturityTab === 'ghost' && !ghostPost && !ghostLoading) {
            handleGenerateGhostPost();
        }
    }, [activeMaturityTab]);

    useEffect(() => {
        if (userProfile.personality && !userProfile.avatar && !userProfile.avatarConfig && !hasAutoGeneratedRef.current) {
            const autoConfig = getAutoAvatarConfig(userProfile.personality);
            const svg = generateAvatarSvg(autoConfig);
            onSave({ ...userProfile, avatar: svg, avatarConfig: autoConfig });
            hasAutoGeneratedRef.current = true;
        }
    }, [userProfile.personality, userProfile.avatar, userProfile.avatarConfig, onSave]);

    const calculateMaturityMetrics = () => {
        const counts = {
            intellect: responses.filter(r => r.phaseId === 'cognitive' || r.phaseId === 'narrative').length,
            empathy: responses.filter(r => r.phaseId === 'emotional' || r.phaseId === 'relational').length,
            style: responses.filter(r => r.phaseId === 'linguistic' || r.phaseId === 'vibe').length,
            history: JournalService.getAll().length
        };
        return {
            intellect: Math.min((counts.intellect / 10) * 100, 100),
            empathy: Math.min((counts.empathy / 10) * 100, 100),
            style: Math.min((counts.style / 10) * 100, 100),
            history: Math.min((counts.history / 20) * 100, 100)
        };
    };

    const handleScanComplete = (avatarUrl: string) => {
        const updated = { ...userProfile, avatar: avatarUrl, avatarConfig: undefined };
        onSave(updated);
        setShowScanner(false);
    };

    const handleUpdateSocial = (connections: SocialConnection[]) => {
        const updated = { ...userProfile, socialConnections: connections };
        onSave(updated);
    };

    const handleSaveAnswer = () => {
        if (!answer.trim() || !trainingMode) return;
        const phase = TRAINING_PHASES.find(p => p.id === trainingMode);
        if (!phase) return;
        const prompt = phase.prompts[currentPromptIdx];
        const newResponse: TrainingResponse = {
            phaseId: trainingMode,
            promptId: prompt.id,
            question: prompt.text,
            answer: answer,
            timestamp: Date.now()
        };
        PersonaTrainingService.saveResponse(newResponse);
        setResponses(PersonaTrainingService.getAllResponses());
        setAnswer('');
        if (typeof Toastify !== 'undefined') Toastify({ text: "Memory Synced", style: { background: "#10b981" } }).showToast();
        if (currentPromptIdx < phase.prompts.length - 1) {
            setCurrentPromptIdx(prev => prev + 1);
        } else {
            setTrainingMode(null);
            setCurrentPromptIdx(0);
        }
    };

    const handleGenerateGhostPost = async () => {
        setGhostLoading(true);
        try {
            const post = await generateSocialPost(userProfile, responses);
            setGhostPost(post);
        } catch (e) {
            console.error("Failed to generate ghost post", e);
        } finally {
            setGhostLoading(false);
        }
    };

    const metrics = calculateMaturityMetrics();
    const activePhase = TRAINING_PHASES.find(p => p.id === trainingMode);
    const connectedSocials = userProfile.socialConnections?.filter(c => c.connected).length || 0;

    return (
        <div className="max-w-6xl mx-auto pb-20">
            {showScanner && <AvatarScanner onComplete={handleScanComplete} onCancel={() => setShowScanner(false)} />}
            {showSocial && <SocialConnector connections={userProfile.socialConnections || []} onUpdate={handleUpdateSocial} onClose={() => setShowSocial(false)} />}

            {/* Training Overlay */}
            {activePhase && (
                <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6 animate-fade-in">
                    <div className="max-w-2xl w-full bg-slate-900 border border-white/10 rounded-[2.5rem] p-10 relative shadow-2xl overflow-hidden">
                         <div className="absolute top-0 left-0 w-full h-1 bg-white/5"><div className="h-full bg-primary transition-all duration-500" style={{ width: `${((currentPromptIdx + 1) / activePhase.prompts.length) * 100}%` }}></div></div>
                         <button onClick={() => { setTrainingMode(null); setAnswer(''); setCurrentPromptIdx(0); }} className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white hover:bg-white/5 rounded-full transition-colors"><X className="w-6 h-6" /></button>
                         <div className="mb-8">
                             <div className="flex items-center gap-3 mb-4">
                                <span className="bg-primary/10 text-primary text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-primary/20">{activePhase.title}</span>
                             </div>
                             <h2 className="text-3xl font-bold text-white font-serif leading-tight">{activePhase.prompts[currentPromptIdx].text}</h2>
                         </div>
                         <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Pour your soul into these words..." className="w-full h-56 bg-white/5 border border-white/10 rounded-2xl p-6 text-lg text-white placeholder:text-slate-600 focus:ring-4 focus:ring-primary/5 outline-none resize-none transition-all font-serif italic mb-8" />
                         <div className="flex justify-between items-center">
                             <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2"><Lock className="w-3 h-3" /> End-to-End Local Encryption Active</p>
                             <button onClick={handleSaveAnswer} disabled={!answer.trim()} className="bg-primary text-primary-foreground px-10 py-4 rounded-xl font-bold shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2">
                                 {currentPromptIdx === activePhase.prompts.length - 1 ? 'Archive Phase' : 'Next Integration'}
                                 <ChevronRight className="w-5 h-5" />
                             </button>
                         </div>
                    </div>
                </div>
            )}

            <header className="mb-12 flex flex-col md:flex-row justify-between items-end gap-6">
                <div>
                    <h1 className="text-5xl font-bold text-foreground font-serif tracking-tight">Digital Soul</h1>
                    <p className="text-muted-foreground mt-2 text-xl font-light">Architecting your immortal consciousness.</p>
                </div>
                <div className="flex bg-muted p-1 rounded-2xl shadow-inner border border-border">
                    <button onClick={() => setActiveMaturityTab('radar')} className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeMaturityTab === 'radar' ? 'bg-background shadow text-primary' : 'text-muted-foreground'}`}>Maturity Radar</button>
                    <button onClick={() => setActiveMaturityTab('ghost')} className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeMaturityTab === 'ghost' ? 'bg-background shadow text-primary' : 'text-muted-foreground'}`}>Social Ghost</button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Insights Panel */}
                <div className="lg:col-span-4 space-y-8">
                    {activeMaturityTab === 'radar' ? (
                        <div className="bg-card rounded-[2.5rem] p-8 shadow-card border border-border animate-fade-in">
                            <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground mb-8 flex items-center gap-2"><BarChart3 className="w-4 h-4" /> Personality Matrix</h3>
                            <div className="space-y-8">
                                {[
                                    { label: 'Cognitive Logic', val: metrics.intellect, color: 'bg-blue-500' },
                                    { label: 'Emotional Depth', val: metrics.empathy, color: 'bg-rose-500' },
                                    { label: 'Linguistic Tone', val: metrics.style, color: 'bg-amber-500' },
                                    { label: 'Historical Context', val: metrics.history, color: 'bg-emerald-500' },
                                ].map(m => (
                                    <div key={m.label}>
                                        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-3">
                                            <span>{m.label}</span>
                                            <span>{Math.round(m.val)}%</span>
                                        </div>
                                        <div className="h-2 bg-muted rounded-full overflow-hidden shadow-inner">
                                            <div className={`h-full ${m.color} transition-all duration-1000 ease-out`} style={{ width: `${m.val}%` }}></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-10 p-5 bg-muted/50 rounded-2xl border border-dashed border-border text-center">
                                <p className="text-[10px] font-bold text-muted-foreground uppercase leading-relaxed">System prediction:<br/><span className="text-primary">{metrics.empathy > 70 ? 'High Sentience Calibration' : 'Logical Foundation Stable'}</span></p>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl border border-white/5 animate-fade-in text-white overflow-hidden relative min-h-[400px]">
                            <Radio className="absolute -top-4 -right-4 w-32 h-32 text-white/5 animate-pulse" />
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2"><Radio className="w-3.5 h-3.5" /> Post Simulation</h3>
                                <button onClick={handleGenerateGhostPost} disabled={ghostLoading} className="text-slate-500 hover:text-white transition-colors">
                                    <RefreshCw className={`w-4 h-4 ${ghostLoading ? 'animate-spin' : ''}`} />
                                </button>
                            </div>
                            <div className="space-y-4">
                                <div className="p-6 bg-white/5 rounded-2xl border border-white/10 italic text-sm text-slate-300 leading-relaxed relative">
                                    {ghostLoading ? (
                                        <div className="flex justify-center py-4">
                                            <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></div>
                                            <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-75 mx-1"></div>
                                            <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-150"></div>
                                        </div>
                                    ) : (
                                        <>
                                            "{ghostPost || 'System offline. Connect social accounts or complete training to activate ghost mode.'}"
                                            <div className="mt-4 flex justify-between items-center opacity-50">
                                                <span className="text-[10px] uppercase font-bold">Generated just now</span>
                                                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="absolute bottom-8 left-8 right-8">
                                <p className="text-[10px] font-bold text-slate-500 uppercase flex justify-between">
                                    <span>Vibe Match</span>
                                    <span className="text-emerald-400">{Math.round(metrics.style)}%</span>
                                </p>
                                <div className="h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                                    <div className="h-full bg-emerald-500" style={{ width: `${metrics.style}%` }}></div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div onClick={() => setShowScanner(true)} className="bg-card rounded-[2.5rem] p-8 border border-border shadow-card group cursor-pointer hover:border-primary transition-all text-center">
                         <div className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-inner">
                            <ScanFace className="w-10 h-10 text-primary" />
                         </div>
                         <h4 className="font-bold text-lg font-serif">Recalibrate Image</h4>
                         <p className="text-xs text-muted-foreground mt-2 leading-relaxed">Perform a high-definition vision sync to update your 3D persona mesh.</p>
                    </div>
                </div>

                {/* Main Training Feed */}
                <div className="lg:col-span-8 space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {TRAINING_PHASES.map((phase, i) => {
                            const completed = responses.filter(r => r.phaseId === phase.id).length;
                            const total = phase.prompts.length;
                            const pct = (completed / total) * 100;
                            return (
                                <div 
                                    key={phase.id} 
                                    onClick={() => { setTrainingMode(phase.id); setCurrentPromptIdx(completed < total ? completed : 0); }}
                                    className={`relative bg-card p-8 rounded-[2rem] border transition-all cursor-pointer group hover:shadow-xl overflow-hidden ${completed === total ? 'border-emerald-200' : 'border-border hover:border-primary'}`}
                                >
                                    <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                                        <BrainCircuit className="w-32 h-32" />
                                    </div>
                                    <div className="flex justify-between items-start mb-4 relative z-10">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Calibration 0{i+1}</span>
                                        {completed === total ? <div className="bg-emerald-500 text-white p-1 rounded-full shadow-lg shadow-emerald-500/20"><Check className="w-3.5 h-3.5 stroke-[3]" /></div> : <Play className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />}
                                    </div>
                                    <h4 className="text-xl font-bold font-serif mb-2 group-hover:text-primary transition-colors">{phase.title.split(': ')[1]}</h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed mb-6 line-clamp-2">{phase.desc}</p>
                                    <div className="flex items-center gap-4 relative z-10">
                                        <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                                            <div className={`h-full transition-all duration-1000 ${completed === total ? 'bg-emerald-500' : 'bg-primary'}`} style={{ width: `${pct}%` }}></div>
                                        </div>
                                        <span className="text-[10px] font-bold text-muted-foreground">{completed}/{total}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="bg-gradient-to-br from-slate-900 to-black rounded-[3rem] p-12 text-white relative overflow-hidden shadow-2xl group cursor-pointer" onClick={() => onNavigate(ViewState.CHAT_BOT)}>
                        <Sparkles className="absolute -bottom-10 -left-10 w-64 h-64 text-white opacity-[0.03] rotate-12 group-hover:opacity-[0.08] transition-all" />
                        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
                            <div className="max-w-md text-center md:text-left">
                                <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] mb-6 border border-white/10">Simulation Protocol</div>
                                <h3 className="text-4xl font-bold font-serif mb-4 text-legacy-gold">Commune with Eternity</h3>
                                <p className="text-slate-400 text-lg leading-relaxed font-light italic">"I am the architect of my own memory, preserved in light and logic."</p>
                                <button className="mt-10 bg-white text-slate-900 px-10 py-4 rounded-2xl font-bold text-sm shadow-xl hover:bg-legacy-gold hover:text-white transition-all flex items-center gap-3 mx-auto md:mx-0">Launch Persona Simulation <ChevronRight className="w-4 h-4" /></button>
                            </div>
                            <div className="w-32 h-32 rounded-full bg-white/5 flex items-center justify-center border border-white/10 shadow-glow animate-pulse-slow">
                                <MessageSquare className="w-12 h-12 text-legacy-gold" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DigitalSelf;
