


import React, { useState, useEffect } from 'react';
import { User, Mic, Video, Image as ImageIcon, MessageSquare, BrainCircuit, Activity, ChevronRight, Zap, Fingerprint, ShieldCheck, ScanFace, Sparkles, Send, X, Check, Lock, Play, Globe } from 'lucide-react';
import { UserProfileData, ViewState, TrainingResponse, SocialConnection } from '../types';
import StorageService, { PersonaTrainingService, JournalService } from '../services/storageService';
import AvatarScanner from './AvatarScanner';
import SocialConnector from './SocialConnector';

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
    const [trainingMode, setTrainingMode] = useState<string | null>(null); // Phase ID
    const [currentPromptIdx, setCurrentPromptIdx] = useState(0);
    const [answer, setAnswer] = useState('');
    const [responses, setResponses] = useState<TrainingResponse[]>([]);

    useEffect(() => {
        setResponses(PersonaTrainingService.getAllResponses());
    }, []);

    const calculateProgress = () => {
        let score = 0;
        // Identity (40%)
        if (userProfile.name !== 'Legacy User') score += 5;
        if (userProfile.bio.length > 50) score += 10;
        if (userProfile.avatar) score += 10;
        if (userProfile.personality) score += 15;
        // Voice (10%)
        if (userProfile.voicePreference) score += 10;
        // Content (20%)
        const journalCount = JournalService.getAll().length;
        if (journalCount > 0) score += 10;
        if (journalCount > 5) score += 10;
        // Deep Training (30%)
        const trainingCount = responses.length;
        if (trainingCount > 0) score += 5;
        if (trainingCount > 5) score += 10;
        if (trainingCount > 15) score += 15;

        return Math.min(score, 100);
    };

    const handleScanComplete = (avatarUrl: string) => {
        const updated = { ...userProfile, avatar: avatarUrl };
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

        if (typeof Toastify !== 'undefined') {
            Toastify({ text: "Training Data Encoded", style: { background: "#10b981" } }).showToast();
        }

        // Move to next
        if (currentPromptIdx < phase.prompts.length - 1) {
            setCurrentPromptIdx(prev => prev + 1);
        } else {
            // End of phase
            setTrainingMode(null);
            setCurrentPromptIdx(0);
        }
    };

    const progress = calculateProgress();
    const activePhase = TRAINING_PHASES.find(p => p.id === trainingMode);
    const connectedSocials = userProfile.socialConnections?.filter(c => c.connected).length || 0;

    return (
        <div className="max-w-5xl mx-auto pb-10">
            {showScanner && (
                <AvatarScanner 
                    onComplete={handleScanComplete}
                    onCancel={() => setShowScanner(false)}
                />
            )}
            
            {showSocial && (
                <SocialConnector 
                    connections={userProfile.socialConnections || []}
                    onUpdate={handleUpdateSocial}
                    onClose={() => setShowSocial(false)}
                />
            )}

            {/* Training Overlay */}
            {activePhase && (
                <div className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-fade-in">
                    <div className="max-w-2xl w-full bg-slate-800 border border-slate-700 rounded-3xl p-8 relative shadow-2xl">
                         <button 
                            onClick={() => { setTrainingMode(null); setAnswer(''); setCurrentPromptIdx(0); }}
                            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                         >
                             <X className="w-6 h-6" />
                         </button>

                         <div className="mb-8">
                             <div className="flex items-center gap-3 mb-2">
                                <span className="bg-brand-500/20 text-brand-400 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-brand-500/30">
                                    {activePhase.title}
                                </span>
                                <span className="text-slate-500 text-xs font-bold uppercase tracking-widest">
                                    Question {currentPromptIdx + 1}/{activePhase.prompts.length}
                                </span>
                             </div>
                             <h2 className="text-2xl md:text-3xl font-bold text-white font-serif leading-relaxed">
                                {activePhase.prompts[currentPromptIdx].text}
                             </h2>
                         </div>

                         <div className="relative mb-6">
                             <textarea 
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                                placeholder="Type your honest answer here..."
                                className="w-full h-48 bg-black/20 border border-slate-600 rounded-2xl p-6 text-lg text-white placeholder:text-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none transition-all font-serif leading-relaxed"
                             />
                             <div className="absolute bottom-4 right-4 flex gap-2">
                                 {/* Future: Add Mic Button here connected to VoiceStudio logic */}
                             </div>
                         </div>

                         <div className="flex justify-between items-center">
                             <p className="text-xs text-slate-500 italic">This data is encrypted and used solely for your persona.</p>
                             <button 
                                onClick={handleSaveAnswer}
                                disabled={!answer.trim()}
                                className="bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-brand-900/50 flex items-center gap-2"
                             >
                                 {currentPromptIdx === activePhase.prompts.length - 1 ? 'Complete Phase' : 'Next Question'}
                                 <ChevronRight className="w-4 h-4" />
                             </button>
                         </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="mb-10">
                <h1 className="text-4xl font-bold text-slate-900 font-serif">The Digital Self</h1>
                <p className="text-slate-500 mt-2 text-lg font-light">Train your AI persona to think, speak, and look like you.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Column: Digital Identity Card */}
                <div className="lg:col-span-4 space-y-6">
                    <div 
                        className="bg-white rounded-3xl shadow-card border border-slate-100 overflow-hidden relative group cursor-pointer transition-transform hover:-translate-y-1 duration-300" 
                        onClick={() => onNavigate(ViewState.PROFILE)}
                    >
                        {/* Holographic Header Effect */}
                        <div className="h-2 bg-gradient-to-r from-legacy-gold via-yellow-200 to-legacy-gold w-full animate-shimmer bg-[length:200%_auto]"></div>
                        
                        <div className="p-6 pb-0">
                            <div className="flex justify-between items-start mb-6">
                                <Fingerprint className="w-8 h-8 text-slate-200" />
                                <div className="bg-slate-900 text-legacy-gold text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border border-legacy-gold/30">
                                    Identity V1.0
                                </div>
                            </div>
                            
                            <div className="aspect-square bg-slate-50 rounded-2xl overflow-hidden relative border border-slate-100 shadow-inner group-hover:shadow-lg transition-all">
                                 {userProfile.avatar ? (
                                    <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                 ) : (
                                    <div className="absolute inset-0 flex items-center justify-center text-slate-300 bg-slate-50">
                                        <User className="w-20 h-20" />
                                    </div>
                                 )}
                                 
                                 {/* Overlay Gradient */}
                                 <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-80 pointer-events-none"></div>
                                 
                                 <div className="absolute bottom-0 left-0 right-0 p-5 text-white pointer-events-none">
                                    <h3 className="font-bold text-2xl font-serif leading-none mb-1">{userProfile.name}</h3>
                                    <p className="text-xs text-slate-300 uppercase tracking-widest font-medium">
                                        {userProfile.personality?.archetype || "Archetype Unknown"}
                                    </p>
                                 </div>

                                 {/* Scan Button Overlay */}
                                 <button 
                                    onClick={(e) => { e.stopPropagation(); setShowScanner(true); }}
                                    className="absolute top-3 right-3 bg-black/30 hover:bg-black/60 backdrop-blur-md text-white p-2.5 rounded-full transition-all opacity-0 group-hover:opacity-100 border border-white/20 z-20 hover:scale-110 shadow-lg"
                                    title="Update with 3D Scan"
                                 >
                                    <ScanFace className="w-5 h-5" />
                                 </button>
                            </div>
                        </div>

                        <div className="p-6">
                            <div className="flex items-center gap-3 text-sm text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                                <span className="font-medium">Secured on Ilive Vault</span>
                            </div>
                        </div>
                    </div>
                    
                    {/* Social Autonomy Card */}
                    <div 
                        onClick={() => setShowSocial(true)}
                        className="bg-gradient-to-br from-indigo-50 to-white rounded-3xl p-6 shadow-soft border border-indigo-100 cursor-pointer group hover:shadow-card transition-all"
                    >
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                <Globe className="w-5 h-5 text-indigo-600" /> Social Autonomy
                            </h3>
                            <div className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider ${connectedSocials > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                                {connectedSocials > 0 ? `${connectedSocials} Active` : 'Offline'}
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                            Connect your social accounts to let your persona learn your communication style and interact on your behalf.
                        </p>
                        <button className="w-full bg-white text-indigo-600 border border-indigo-200 text-xs font-bold py-2.5 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            Manage Connections
                        </button>
                    </div>

                    {/* Training Status Dashboard */}
                    <div className="bg-white rounded-3xl p-6 shadow-soft border border-slate-100">
                        <div className="flex justify-between items-center mb-4">
                            <div className="flex items-center gap-2">
                                <Activity className="w-4 h-4 text-legacy-gold" />
                                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Model Accuracy</span>
                            </div>
                            <span className="text-2xl font-bold text-slate-900 font-serif">{progress}%</span>
                        </div>
                        
                        <div className="h-3 bg-slate-100 rounded-full overflow-hidden mb-4 shadow-inner">
                            <div 
                                className="h-full bg-gradient-to-r from-legacy-gold to-amber-500 rounded-full transition-all duration-1000 ease-out" 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                        
                        <p className="text-xs text-slate-400 leading-relaxed font-medium">
                            {progress < 40 
                                ? "Complete your Profile and Phase 1 training to boost your persona's accuracy." 
                                : progress < 80
                                ? "Great progress. Use the Deep Clone modules to add psychological depth."
                                : "Your persona is highly trained. Regular check-ins will maintain relevance."}
                        </p>
                    </div>
                </div>

                {/* Right Column: Training Modules */}
                <div className="lg:col-span-8 space-y-8">
                    
                    {/* Deep Training Section */}
                    <div>
                         <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2 mb-6">
                            <BrainCircuit className="w-5 h-5 text-brand-600" />
                            Deep Persona Training
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {TRAINING_PHASES.map((phase, idx) => {
                                const completedCount = responses.filter(r => r.phaseId === phase.id).length;
                                const totalCount = phase.prompts.length;
                                const isComplete = completedCount === totalCount;
                                const progressPercent = (completedCount / totalCount) * 100;

                                return (
                                    <div 
                                        key={phase.id}
                                        onClick={() => { setTrainingMode(phase.id); setCurrentPromptIdx(completedCount < totalCount ? completedCount : 0); }}
                                        className={`bg-white p-6 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${isComplete ? 'border-emerald-200 hover:border-emerald-300' : 'border-slate-100 hover:border-brand-300 hover:shadow-lg'}`}
                                    >
                                        <div className="flex justify-between items-start mb-3 relative z-10">
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Phase {idx + 1}</span>
                                            {isComplete ? (
                                                <div className="bg-emerald-100 text-emerald-600 p-1 rounded-full"><Check className="w-3 h-3" /></div>
                                            ) : (
                                                <div className="bg-slate-100 text-slate-400 p-1 rounded-full group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors"><Play className="w-3 h-3" /></div>
                                            )}
                                        </div>
                                        <h4 className="font-bold text-slate-800 mb-1 group-hover:text-brand-700 transition-colors relative z-10">{phase.title.split(': ')[1]}</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed mb-4 relative z-10">{phase.desc}</p>
                                        
                                        {/* Progress Bar */}
                                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden relative z-10">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${isComplete ? 'bg-emerald-500' : 'bg-brand-500'}`} 
                                                style={{ width: `${progressPercent}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2 mb-6">
                            <Zap className="w-5 h-5 text-amber-500" />
                            Studio Tools
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <ModuleCard 
                                icon={Mic}
                                title="Voice Cloning"
                                desc="Train your AI to speak with your unique voice using advanced synthesis."
                                color="text-rose-600 bg-rose-50"
                                borderColor="hover:border-rose-200"
                                onClick={() => onNavigate(ViewState.VOICE_STUDIO)}
                                status={userProfile.voicePreference ? 'Active' : 'Setup Required'}
                                statusColor={userProfile.voicePreference ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}
                            />
                            <ModuleCard 
                                icon={Video}
                                title="Motion Legacy"
                                desc="Generate cinematic video content to capture your presence."
                                color="text-sky-600 bg-sky-50"
                                borderColor="hover:border-sky-200"
                                onClick={() => onNavigate(ViewState.VEO_STUDIO)}
                                status="Studio Tool"
                                statusColor="bg-slate-100 text-slate-500"
                            />
                             <ModuleCard 
                                icon={ImageIcon}
                                title="Visual Style"
                                desc="Define the aesthetic parameters of your digital legacy."
                                color="text-amber-600 bg-amber-50"
                                borderColor="hover:border-amber-200"
                                onClick={() => onNavigate(ViewState.IMAGE_STUDIO)}
                                status="Studio Tool"
                                statusColor="bg-slate-100 text-slate-500"
                            />
                             <ModuleCard 
                                icon={MessageSquare}
                                title="Live Interview"
                                desc="Casual conversation mode for unstructured memory capture."
                                color="text-indigo-600 bg-indigo-50"
                                borderColor="hover:border-indigo-200"
                                onClick={() => onNavigate(ViewState.LIVE_AVATAR)}
                                status="Interactive"
                                statusColor="bg-blue-100 text-blue-700"
                            />
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 text-white relative overflow-hidden group cursor-pointer shadow-xl" onClick={() => onNavigate(ViewState.CHAT_BOT)}>
                        {/* Background Effect */}
                        <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 duration-700">
                            <BrainCircuit className="w-48 h-48" />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                            <div>
                                <h3 className="text-2xl font-bold font-serif mb-2 text-legacy-gold">Test Your Persona</h3>
                                <p className="text-slate-300 mb-6 max-w-md leading-relaxed font-light">
                                    Interact with your digital twin to verify its knowledge base, emotional tone, and advice accuracy in real-time.
                                </p>
                                <button className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold text-sm shadow-lg hover:bg-legacy-gold hover:text-white transition-all inline-flex items-center gap-2">
                                    Start Simulation <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center border border-white/20 shadow-glow backdrop-blur-sm">
                                <Zap className="w-8 h-8 text-legacy-gold" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ModuleCard = ({ icon: Icon, title, desc, color, borderColor, onClick, status, statusColor }: any) => (
    <div onClick={onClick} className={`bg-white p-6 rounded-3xl border border-slate-100 shadow-soft hover:shadow-card transition-all cursor-pointer group ${borderColor}`}>
        <div className="flex justify-between items-start mb-5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color} shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                <Icon className="w-6 h-6" />
            </div>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${statusColor}`}>
                {status}
            </span>
        </div>
        <h4 className="font-bold text-lg text-slate-900 mb-2 font-serif group-hover:text-slate-700 transition-colors">{title}</h4>
        <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
    </div>
);

export default DigitalSelf;