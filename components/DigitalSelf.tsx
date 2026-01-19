
import React, { useState, useEffect, useMemo } from 'react';
import { MessageSquare, BrainCircuit, ChevronRight, ScanFace, Sparkles, X, Check, Lock, Globe, BarChart3, Radio, RefreshCw, HeartPulse, Shield, Database, Play, Fingerprint, Zap, ScrollText, Loader2, Edit2 } from 'lucide-react';
import { UserProfileData, ViewState, TrainingResponse, SoulMetrics } from '../types';
import StorageService from '../services/storageService';
import { generateSocialPost, generateSoulManifesto } from '../services/geminiService';
import AvatarScanner from './AvatarScanner';
import SocialConnector from './SocialConnector';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from './ui';

declare var Toastify: any;

interface DigitalSelfProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
    onSave: (profile: UserProfileData) => void;
}

const TRAINING_PHASES = [
    {
        id: 'linguistic',
        title: 'Phase 1: Linguistic Fingerprinting',
        desc: 'Capturing your natural cadence, slang usage, sentence structure, and conversational tone.',
        prompts: [
            { id: 'p1_rant', text: "Type a raw rant about a minor daily annoyance. Don't filter—use your natural punctuation and text style." },
            { id: 'p1_comfort', text: "Write exactly what you'd say to a heartbroken friend. Do you offer solutions, or just listen?" },
            { id: 'p1_debate', text: "Defend a controversial but harmless opinion (e.g., pizza toppings). Show me your argumentative vocabulary." }
        ]
    },
    {
        id: 'cognitive',
        title: 'Phase 2: Cognitive & Values',
        desc: 'Capturing your logic patterns, inherent biases, risk tolerance, and core value hierarchies.',
        prompts: [
            { id: 'p2_crisis', text: "You're late for a flight and your phone is dead. Walk me through your internal monologue step-by-step." },
            { id: 'p2_value', text: "You have $10,000 that you must spend in one hour (no saving). List exactly what you buy and why." }
        ]
    },
    {
        id: 'emotional',
        title: 'Phase 3: Emotional & Coping',
        desc: 'Capturing your triggers, trauma response, defense mechanisms, and spiritual grounding.',
        prompts: [
            { id: 'p3_wound', text: "Describe a time you felt truly insignificant. What was the specific sentence you told yourself?" },
            { id: 'p3_coping', text: "When life feels like it's falling apart, what is the very first thing you do to feel safe?" }
        ]
    },
    {
        id: 'relational',
        title: 'Phase 4: Relational Dynamics',
        desc: 'Capturing your attachment style, boundaries, social energy usage, and empathy levels.',
        prompts: [
            { id: 'p4_attraction', text: "Describe the 'energy' of the people you are naturally drawn to. Are you the anchor or the kite?" },
            { id: 'p4_boundary', text: "Write the exact sentence you use to say 'no' to a demanding favor from a family member." }
        ]
    },
    {
        id: 'narrative',
        title: 'Phase 5: Narrative & Worldview',
        desc: 'Capturing your life story arc, philosophical leanings, and future legacy intent.',
        prompts: [
            { id: 'p5_origin', text: "If your childhood was a movie genre, what would it be? Give me the tagline for the movie of your youth." },
            { id: 'p5_success', text: "Finish this sentence: 'I will know I have truly made it in life when...'" }
        ]
    }
];

const SoulMap: React.FC<{ metrics: SoulMetrics }> = ({ metrics }) => {
    const points = useMemo(() => {
        const center = 50;
        const size = 35;
        // Normalize 0-100 to 0-1 range for calculation
        return [
            { x: center, y: center - (size * metrics.cognitiveFidelity / 100), label: 'Logic' },
            { x: center + (size * metrics.emotionalResonance / 100), y: center, label: 'Emotion' },
            { x: center, y: center + (size * metrics.historicalDepth / 100), label: 'History' },
            { x: center - (size * metrics.linguisticAccuracy / 100), y: center, label: 'Voice' },
        ];
    }, [metrics]);

    const polygonPath = points.map(p => `${p.x},${p.y}`).join(' ');

    return (
        <div className="relative w-full aspect-square bg-[#020617] rounded-full border border-white/5 flex items-center justify-center p-8 group shadow-[inset_0_0_80px_rgba(0,0,0,1)] overflow-hidden">
            {/* Holographic Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(180,148,31,0.1)_0%,transparent_60%)] opacity-60 animate-pulse-slow"></div>
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05]"></div>
            
            <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_25px_rgba(180,148,31,0.4)] overflow-visible">
                {/* Rotating Rings */}
                <g className="origin-center animate-spin-slow" style={{ opacity: 0.2 }}>
                    <circle cx="50" cy="50" r="30" fill="none" stroke="#B4941F" strokeWidth="0.1" strokeDasharray="1, 3" />
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#B4941F" strokeWidth="0.1" strokeDasharray="4, 4" />
                </g>

                {/* Axes */}
                <line x1="50" y1="10" x2="50" y2="90" stroke="#334155" strokeWidth="0.2" />
                <line x1="10" y1="50" x2="90" y2="50" stroke="#334155" strokeWidth="0.2" />

                {/* The Shape */}
                <motion.polygon
                    points={polygonPath}
                    fill="url(#soulGradient)"
                    fillOpacity="0.6"
                    stroke="#F9F1D8"
                    strokeWidth="0.5"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 1.2, ease: "backOut" }}
                    className="drop-shadow-[0_0_15px_rgba(249,241,216,0.6)]"
                />
                
                {/* Vertices */}
                {points.map((p, i) => (
                    <g key={i}>
                        <motion.circle 
                            cx={p.x} cy={p.y} r="1.5" fill="#B4941F" 
                            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 + i * 0.1 }}
                            className="drop-shadow-[0_0_5px_#B4941F]"
                        />
                        <text x={p.x} y={p.y > 50 ? p.y + 8 : p.y - 6} fontSize="3" fill="#94a3b8" textAnchor="middle" className="font-mono font-bold uppercase tracking-wider">{p.label}</text>
                    </g>
                ))}

                <defs>
                    <radialGradient id="soulGradient" cx="0.5" cy="0.5" r="0.5" fx="0.5" fy="0.5">
                        <stop offset="0%" stopColor="#B4941F" />
                        <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                    </radialGradient>
                </defs>
            </svg>
        </div>
    );
};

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
    const [manifestoLoading, setManifestoLoading] = useState(false);
    
    // Manifesto Editing
    const [isEditingManifesto, setIsEditingManifesto] = useState(false);
    const [editedManifesto, setEditedManifesto] = useState('');

    useEffect(() => {
        setResponses(StorageService.Persona.getAllResponses());
    }, []);

    const metrics: SoulMetrics = useMemo(() => StorageService.Fidelity.getSoulMetrics(), [responses]);

    const handleSaveAnswer = () => {
        if (!answer.trim() || !trainingMode) return;
        const phase = TRAINING_PHASES.find(p => p.id === trainingMode);
        if (!phase) return;
        
        const newResponse: TrainingResponse = {
            phaseId: trainingMode,
            promptId: phase.prompts[currentPromptIdx].id,
            question: phase.prompts[currentPromptIdx].text,
            answer: answer,
            timestamp: Date.now()
        };
        StorageService.Persona.saveResponse(newResponse);
        setResponses(StorageService.Persona.getAllResponses());
        setAnswer('');
        
        if (currentPromptIdx < phase.prompts.length - 1) {
            setCurrentPromptIdx(prev => prev + 1);
        } else {
            setTrainingMode(null);
            setCurrentPromptIdx(0);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Persona Synchronized", style: { background: "#10b981" } }).showToast();
        }
    };

    const handleGenerateManifesto = async () => {
        if (responses.length < 5) {
            if (typeof Toastify !== 'undefined') Toastify({ text: "Deeper knowledge needed (Min 5 phases)", style: { background: "#f59e0b" } }).showToast();
            return;
        }
        setManifestoLoading(true);
        try {
            const manifesto = await generateSoulManifesto(responses);
            onSave({ ...userProfile, personality: { ...userProfile.personality!, soulManifesto: manifesto } });
            if (typeof Toastify !== 'undefined') Toastify({ text: "Manifesto Archetype Sealed", style: { background: "#10b981" } }).showToast();
        } catch (e) {
            console.error(e);
        } finally { setManifestoLoading(false); }
    };

    const activePhase = TRAINING_PHASES.find(p => p.id === trainingMode);

    return (
        <div className="max-w-6xl mx-auto pb-20 animate-fade-in px-4">
            {showScanner && <AvatarScanner onComplete={(url) => { onSave({...userProfile, avatar: url}); setShowScanner(false); }} onCancel={() => setShowScanner(false)} />}
            {showSocial && <SocialConnector connections={userProfile.socialConnections || []} onUpdate={(c) => onSave({...userProfile, socialConnections: c})} onClose={() => setShowSocial(false)} />}

            <AnimatePresence>
                {activePhase && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-slate-950/98 backdrop-blur-3xl flex flex-col items-center justify-center p-4 md:p-6 overflow-y-auto">
                        <div className="max-w-2xl w-full bg-slate-900 border border-white/10 rounded-[2.5rem] md:rounded-[3rem] p-8 md:p-12 relative shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
                             <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
                                <div className="h-full bg-legacy-gold transition-all duration-500" style={{ width: `${((currentPromptIdx + 1) / activePhase.prompts.length) * 100}%` }}></div>
                             </div>
                             <button onClick={() => setTrainingMode(null)} className="absolute top-6 right-6 md:top-8 md:right-8 text-slate-500 hover:text-white transition-colors p-2"><X className="w-6 h-6 md:w-8 md:h-8" /></button>
                             <span className="bg-primary/20 text-primary text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-[0.2em] border border-primary/30 w-fit mb-6 md:mb-8">{activePhase.title}</span>
                             <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white font-serif leading-tight mb-8 md:mb-10 tracking-tight">{activePhase.prompts[currentPromptIdx].text}</h2>
                             <textarea 
                                value={answer} 
                                onChange={(e) => setAnswer(e.target.value)} 
                                placeholder="Express your unfiltered consciousness..." 
                                className="w-full flex-1 min-h-[150px] md:min-h-[200px] bg-white/5 border border-white/10 rounded-[2rem] p-6 md:p-8 text-lg md:text-xl text-white outline-none font-serif italic mb-8 md:mb-10 focus:ring-4 focus:ring-primary/10 transition-all" 
                             />
                             <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                                <div className="flex items-center gap-2 text-slate-500">
                                    <Shield className="w-4 h-4 text-emerald-500" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest">End-to-End Encryption</span>
                                </div>
                                <button onClick={handleSaveAnswer} disabled={!answer.trim()} className="w-full sm:w-auto bg-primary text-primary-foreground h-14 md:h-16 px-8 md:px-10 rounded-2xl font-black shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 text-sm uppercase tracking-widest">
                                    {currentPromptIdx === activePhase.prompts.length - 1 ? 'Archive Module' : 'Commit Logic'}
                                    <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
                                </button>
                             </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <header className="mb-10 md:mb-14 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-6">
                <div>
                    <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-foreground font-serif tracking-tighter">Digital Soul</h1>
                    <p className="text-muted-foreground mt-3 text-lg sm:text-xl font-light">The architecture of your interactive eternity.</p>
                </div>
                <div className="flex bg-muted p-1.5 rounded-[1.5rem] border border-border shadow-inner w-full md:w-auto">
                    <button onClick={() => setActiveMaturityTab('radar')} className={`flex-1 md:flex-none px-6 md:px-8 py-3 rounded-[1.2rem] text-xs font-black uppercase tracking-[0.2em] transition-all ${activeMaturityTab === 'radar' ? 'bg-background shadow-lg text-primary' : 'text-muted-foreground'}`}>Soul Map</button>
                    <button onClick={() => setActiveMaturityTab('ghost')} className={`flex-1 md:flex-none px-6 md:px-8 py-3 rounded-[1.2rem] text-xs font-black uppercase tracking-[0.2em] transition-all ${activeMaturityTab === 'ghost' ? 'bg-background shadow-lg text-primary' : 'text-muted-foreground'}`}>Social Mirror</button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <div className="lg:col-span-4 space-y-10 order-2 lg:order-1">
                    {activeMaturityTab === 'radar' ? (
                        <div className="bg-card rounded-[3rem] p-10 border border-border relative overflow-hidden animate-fade-in shadow-card group hover:shadow-2xl transition-all">
                            <h3 className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground mb-8 flex items-center gap-3"><BarChart3 className="w-5 h-5" /> Neural Geometry</h3>
                            <SoulMap metrics={metrics} />
                            <div className="mt-12 space-y-6">
                                {userProfile.personality?.soulManifesto ? (
                                    <div className="p-6 bg-primary/5 rounded-[2rem] border border-primary/10 relative overflow-hidden group">
                                        <ScrollText className="absolute -bottom-4 -right-4 w-20 h-20 text-primary opacity-5 group-hover:opacity-10 transition-opacity" />
                                        <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-3 flex justify-between items-center">
                                            Legacy Manifest
                                            {!isEditingManifesto && (
                                                <button onClick={() => { setIsEditingManifesto(true); setEditedManifesto(userProfile.personality?.soulManifesto || ''); }} className="text-muted-foreground hover:text-primary p-1 rounded-full hover:bg-primary/10 transition-colors"><Edit2 className="w-3 h-3" /></button>
                                            )}
                                        </h4>
                                        
                                        {isEditingManifesto ? (
                                            <div className="space-y-3">
                                                <textarea 
                                                    value={editedManifesto} 
                                                    onChange={(e) => setEditedManifesto(e.target.value)} 
                                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs leading-relaxed font-serif italic outline-none focus:ring-2 focus:ring-primary/20"
                                                    rows={6}
                                                />
                                                <div className="flex justify-end gap-2">
                                                    <button onClick={() => setIsEditingManifesto(false)} className="text-[10px] font-bold text-muted-foreground hover:text-foreground">Cancel</button>
                                                    <button onClick={() => {
                                                        onSave({ ...userProfile, personality: { ...userProfile.personality!, soulManifesto: editedManifesto } });
                                                        setIsEditingManifesto(false);
                                                        if (typeof Toastify !== 'undefined') Toastify({ text: "Manifesto Updated", style: { background: "#10b981" } }).showToast();
                                                    }} className="text-[10px] font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg hover:bg-primary hover:text-white transition-all">Save</button>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-xs text-muted-foreground leading-relaxed italic line-clamp-4 font-serif">"{userProfile.personality.soulManifesto}"</p>
                                        )}
                                        
                                        {!isEditingManifesto && (
                                            <button onClick={() => handleGenerateManifesto()} className="mt-4 text-[9px] font-black text-primary uppercase tracking-widest flex items-center gap-1 hover:underline">
                                                {manifestoLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                                                Regenerate Identity
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <button 
                                        onClick={handleGenerateManifesto} 
                                        disabled={responses.length < 5 || manifestoLoading}
                                        className="w-full py-5 rounded-2xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-legacy-gold transition-colors disabled:opacity-50 shadow-xl"
                                    >
                                        {manifestoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScrollText className="w-4 h-4" />}
                                        Generate Identity Manifesto
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="bg-slate-900 rounded-[3rem] p-10 shadow-2xl border border-white/5 text-white animate-fade-in relative min-h-[500px] overflow-hidden flex flex-col">
                            <Radio className="absolute -top-12 -right-12 w-64 h-64 text-white/5 animate-pulse" />
                            <div className="flex justify-between items-center mb-10 relative z-10">
                                <h3 className="text-xs font-black uppercase tracking-[0.3em] text-slate-500 flex items-center gap-3"><Radio className="w-5 h-5" /> Resonance Mirror</h3>
                                <button onClick={async () => { setGhostLoading(true); try { const post = await generateSocialPost(userProfile, responses); setGhostPost(post); } finally { setGhostLoading(false); } }} disabled={ghostLoading} className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-colors"><RefreshCw className={`w-5 h-5 ${ghostLoading ? 'animate-spin' : ''}`} /></button>
                            </div>
                            <div className="flex-1 p-10 bg-white/[0.03] rounded-[2.5rem] border border-white/5 italic text-xl text-slate-300 leading-relaxed relative group overflow-y-auto font-serif shadow-inner">
                                <Sparkles className="absolute -top-4 -left-4 w-10 h-10 text-legacy-gold opacity-50" />
                                {ghostLoading ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-4 opacity-50">
                                        <Zap className="w-12 h-12 animate-pulse text-legacy-gold" />
                                        <span className="text-[10px] uppercase font-black tracking-widest text-white">Synthesizing Twin...</span>
                                    </div>
                                ) : (
                                    <>{ghostPost || "Synchronize more modules to activate the persona mirror."}</>
                                )}
                            </div>
                        </div>
                    )}
                    
                    <button onClick={() => setShowScanner(true)} className="w-full bg-card rounded-[3rem] p-10 border border-border shadow-card group hover:border-primary transition-all text-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="w-28 h-28 rounded-[2rem] bg-muted flex items-center justify-center mx-auto mb-8 group-hover:scale-110 transition-transform relative z-10 shadow-inner">
                            <ScanFace className="w-14 h-14 text-primary" />
                        </div>
                        <h4 className="font-black text-2xl font-serif relative z-10">Mesh Synthesis</h4>
                        <p className="text-xs text-muted-foreground mt-3 leading-relaxed font-medium relative z-10">Sync your physical geometry to update your digital twin mesh.</p>
                    </button>
                </div>

                <div className="lg:col-span-8 space-y-12 order-1 lg:order-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {TRAINING_PHASES.map((phase, i) => {
                            const completed = responses.filter(r => r.phaseId === phase.id).length;
                            const total = phase.prompts.length;
                            const pct = (completed / total) * 100;
                            return (
                                <div 
                                    key={phase.id} 
                                    onClick={() => { setTrainingMode(phase.id); setCurrentPromptIdx(completed < total ? completed : 0); }} 
                                    className={`relative bg-card p-10 rounded-[2.5rem] border-2 transition-all cursor-pointer group hover:shadow-2xl overflow-hidden ${completed === total ? 'border-emerald-200 bg-emerald-50/5' : 'border-border hover:border-primary'}`}
                                >
                                    <div className="absolute top-0 right-0 p-10 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity">
                                        <BrainCircuit className="w-40 h-40" />
                                    </div>
                                    <div className="flex justify-between items-start mb-8 relative z-10">
                                        <Badge variant={completed === total ? 'success' : 'default'} className="rounded-lg">Block 0{i+1}</Badge>
                                        {completed === total ? (
                                            <div className="bg-emerald-500 text-white p-2 rounded-full">
                                                <Check className="w-5 h-5 stroke-[4]" />
                                            </div>
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                                                <Play className="w-6 h-6 ml-1 fill-current" />
                                            </div>
                                        )}
                                    </div>
                                    <h4 className="text-3xl font-black font-serif mb-4 group-hover:text-primary transition-colors tracking-tight leading-none">{phase.title.split(': ')[1]}</h4>
                                    <p className="text-sm text-muted-foreground leading-relaxed mb-10 line-clamp-2 font-medium opacity-80">{phase.desc}</p>
                                    <div className="flex items-center gap-6 relative z-10">
                                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden p-0.5">
                                            <div className={`h-full transition-all duration-1000 rounded-full ${completed === total ? 'bg-emerald-500' : 'bg-primary'}`} style={{ width: `${pct}%` }}></div>
                                        </div>
                                        <span className="text-xs font-black text-muted-foreground tabular-nums">{completed}/{total}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-black rounded-[2.5rem] md:rounded-[4rem] p-8 md:p-16 text-white relative overflow-hidden shadow-2xl group cursor-pointer border border-white/5" onClick={() => onNavigate(ViewState.ECHO_CHAMBER)}>
                        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[150px] -translate-y-1/2 translate-x-1/2 opacity-50 group-hover:opacity-80 transition-opacity"></div>
                        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-10 md:gap-16">
                            <div className="max-w-lg text-center lg:text-left">
                                <div className="inline-flex items-center gap-3 bg-white/5 px-6 py-2.5 rounded-full text-[11px] font-black uppercase tracking-[0.3em] mb-8 md:mb-10 border border-white/10 shadow-xl">
                                    <div className="w-2 h-2 bg-legacy-gold rounded-full animate-pulse"></div> 
                                    Internal Resonance Active
                                </div>
                                <h3 className="text-4xl md:text-6xl font-black font-serif mb-6 md:mb-8 text-legacy-gold tracking-tighter">Echo Chamber</h3>
                                <p className="text-slate-400 text-lg md:text-2xl leading-relaxed font-light italic opacity-95">Engage in a closed-loop dialogue with your current persona to test fidelity.</p>
                                <button className="mt-10 md:mt-14 bg-white text-slate-900 px-10 md:px-14 py-5 md:py-6 rounded-2xl font-black text-lg md:text-xl shadow-2xl hover:bg-legacy-gold hover:text-white transition-all flex items-center gap-5 mx-auto lg:mx-0 active:scale-95 group">
                                    Launch Mirror 
                                    <ChevronRight className="w-6 h-6 md:w-7 md:h-7 group-hover:translate-x-2 transition-transform" />
                                </button>
                            </div>
                            <div className="w-48 h-48 md:w-64 md:h-64 rounded-[4rem] bg-white/5 flex items-center justify-center border border-white/10 animate-float relative shrink-0">
                                <MessageSquare className="w-20 h-20 md:w-24 md:h-24 text-legacy-gold relative z-10" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DigitalSelf;
