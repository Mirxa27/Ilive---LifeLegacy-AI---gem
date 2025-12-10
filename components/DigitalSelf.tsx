import React, { useState } from 'react';
import { User, Mic, Video, Image as ImageIcon, MessageSquare, BrainCircuit, Activity, ChevronRight, Zap, Fingerprint, ShieldCheck, ScanFace } from 'lucide-react';
import { UserProfileData, ViewState } from '../types';
import { JournalService } from '../services/storageService';
import AvatarScanner from './AvatarScanner';

interface DigitalSelfProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
    onSave: (profile: UserProfileData) => void;
}

const DigitalSelf: React.FC<DigitalSelfProps> = ({ userProfile, onNavigate, onSave }) => {
    const [showScanner, setShowScanner] = useState(false);

    // Calculate REAL training progress based on actual data
    const calculateProgress = () => {
        let score = 0;
        
        // Identity (40%)
        if (userProfile.name !== 'Legacy User') score += 5;
        if (userProfile.bio.length > 50) score += 10;
        if (userProfile.avatar) score += 10;
        if (userProfile.personality) score += 15;
        
        // Voice (20%)
        if (userProfile.voicePreference) score += 20;

        // Content / Memory (40%)
        const journalCount = JournalService.getAll().length;
        if (journalCount > 0) score += 10;
        if (journalCount > 5) score += 10;
        if (journalCount > 10) score += 20;

        return Math.min(score, 100);
    };

    const handleScanComplete = (avatarUrl: string) => {
        const updated = { ...userProfile, avatar: avatarUrl };
        onSave(updated);
        setShowScanner(false);
    };

    const progress = calculateProgress();

    return (
        <div className="max-w-5xl mx-auto pb-10">
            {showScanner && (
                <AvatarScanner 
                    onComplete={handleScanComplete}
                    onCancel={() => setShowScanner(false)}
                />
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
                                ? "Complete your Profile and add Journal entries to boost your persona's accuracy." 
                                : progress < 80
                                ? "Great progress. Use the Live Interview to add depth to your voice model."
                                : "Your persona is highly trained. Regular check-ins will maintain relevance."}
                        </p>
                    </div>
                </div>

                {/* Right Column: Training Modules */}
                <div className="lg:col-span-8 space-y-8">
                    <div>
                        <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2 mb-6">
                            <BrainCircuit className="w-5 h-5 text-slate-900" />
                            Core Training Modules
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <ModuleCard 
                                icon={Mic}
                                title="Voice Cloning"
                                desc="Train your AI to speak with your unique voice and cadence using advanced audio synthesis."
                                color="text-rose-600 bg-rose-50"
                                borderColor="hover:border-rose-200"
                                onClick={() => onNavigate(ViewState.VOICE_STUDIO)}
                                status={userProfile.voicePreference ? 'Active' : 'Setup Required'}
                                statusColor={userProfile.voicePreference ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}
                            />
                            <ModuleCard 
                                icon={MessageSquare}
                                title="Live Interview"
                                desc="Engage in deep conversation to teach the AI your history, values, and mannerisms."
                                color="text-indigo-600 bg-indigo-50"
                                borderColor="hover:border-indigo-200"
                                onClick={() => onNavigate(ViewState.LIVE_AVATAR)}
                                status="Interactive"
                                statusColor="bg-blue-100 text-blue-700"
                            />
                            <ModuleCard 
                                icon={Video}
                                title="Motion Legacy"
                                desc="Generate cinematic video content to capture your physical presence and style."
                                color="text-sky-600 bg-sky-50"
                                borderColor="hover:border-sky-200"
                                onClick={() => onNavigate(ViewState.VEO_STUDIO)}
                                status="Studio Tool"
                                statusColor="bg-slate-100 text-slate-500"
                            />
                            <ModuleCard 
                                icon={ImageIcon}
                                title="Visual Style"
                                desc="Define the aesthetic parameters and visual context of your digital legacy."
                                color="text-amber-600 bg-amber-50"
                                borderColor="hover:border-amber-200"
                                onClick={() => onNavigate(ViewState.IMAGE_STUDIO)}
                                status="Studio Tool"
                                statusColor="bg-slate-100 text-slate-500"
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