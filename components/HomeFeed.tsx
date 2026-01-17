
import React, { useEffect, useState } from 'react';
import { Sparkles, MapPin, Lock, Volume2, StopCircle, Mic, ImageIcon, BrainCircuit, ShieldCheck, Database, Zap, X, History, ChevronRight, Activity, ShieldAlert, Map, Hourglass, Film } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import StorageService from '../services/storageService';
import { generateDailyQuote, generateSpeech, playPCMData } from '../services/geminiService';
import { agentService, AgentActivity } from '../services/agentService';
import { FeedItem, UserProfileData, ViewState } from '../types';
import { Card, CardContent, PageTransition, Button } from './ui';

interface HomeFeedProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
}

const HomeFeed: React.FC<HomeFeedProps> = ({ userProfile, onNavigate }) => {
    const [feed, setFeed] = useState<FeedItem[]>([]);
    const [quote, setQuote] = useState('');
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [fidelity, setFidelity] = useState(0);
    const [agentActivities, setAgentActivities] = useState<AgentActivity[]>([]);
    const [showSuccessionAlert, setShowSuccessionAlert] = useState(false);

    useEffect(() => {
        const refreshData = () => {
            setFeed(StorageService.Feed.getFeed());
            setFidelity(StorageService.Fidelity.calculateFidelity());
            const settings = StorageService.Legacy.getSettings();
            setShowSuccessionAlert(!settings.isEnabled || !settings.executorEmail);
        };

        refreshData();
        agentService.start();
        
        const handleFidelityUpdate = () => refreshData();
        window.addEventListener('fidelity-update', handleFidelityUpdate);
        window.addEventListener('agent-activity-update', () => setAgentActivities(agentService.getActivities().filter(a => a.status === 'pending')));

        // Load Quote logic
        const loadQuote = async () => {
            try {
                const q = await generateDailyQuote(userProfile.personality?.archetype || 'Visionary', userProfile.name);
                setQuote(q);
            } catch (e) {
                setQuote("Your legacy is the love you leave behind.");
            }
        };
        loadQuote();

        return () => {
            window.removeEventListener('fidelity-update', handleFidelityUpdate);
            agentService.stop();
        };
    }, [userProfile]);

    const handleListen = async () => {
        if (isSpeaking) return;
        setIsSpeaking(true);
        try {
            const voice = userProfile.voicePreference?.voiceId || 'Zephyr';
            const audioData = await generateSpeech(quote, voice);
            const source = await playPCMData(audioData);
            source.onended = () => setIsSpeaking(false);
        } catch (e) {
            setIsSpeaking(false);
        }
    };

    return (
        <PageTransition className="max-w-4xl mx-auto px-6 pb-40">
            <header className="mb-10 flex justify-between items-start pt-6">
                <div>
                    <motion.h1 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-5xl font-black font-serif text-foreground leading-none tracking-tighter"
                    >
                        Welcome, <span className="text-legacy-gold italic">{userProfile.name.split(' ')[0]}</span>
                    </motion.h1>
                    <div className="flex items-center gap-3 mt-4">
                        <div className="flex items-center gap-1.5 bg-emerald-500/10 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">
                            <ShieldCheck className="w-3 h-3" /> Secure Node
                        </div>
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest opacity-60">
                           <Activity className="w-3 h-3 inline mr-1" /> Core Fidelity: {fidelity}%
                        </div>
                    </div>
                </div>
                <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-border p-1 group cursor-pointer" onClick={() => onNavigate(ViewState.PROFILE)}>
                    <img src={userProfile.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${userProfile.name}`} className="w-full h-full rounded-xl object-cover transition-transform group-hover:scale-110" alt="Profile" />
                </div>
            </header>

            {/* Growth Loop: Succession Risk Alert */}
            <AnimatePresence>
                {showSuccessionAlert && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mb-8 overflow-hidden"
                    >
                        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6 shadow-sm">
                            <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0">
                                <ShieldAlert className="w-6 h-6" />
                            </div>
                            <div className="flex-1 text-center md:text-left">
                                <h4 className="font-black text-rose-900 dark:text-rose-200 text-sm uppercase tracking-wider">Succession Risk Detected</h4>
                                <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">Your legacy vault is currently without a designated heir. In the event of inactivity, your data will remain locked forever.</p>
                            </div>
                            <Button variant="destructive" size="sm" onClick={() => onNavigate(ViewState.PROFILE)} className="whitespace-nowrap">
                                Fix Continuity Plan
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Daily Resonance */}
            <motion.div 
                whileHover={{ y: -5 }}
                className="relative overflow-hidden rounded-[3rem] bg-card border border-border p-10 shadow-soft mb-12 group"
            >
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-legacy-gold/5 rounded-full blur-[100px] group-hover:bg-legacy-gold/10 transition-colors duration-1000"></div>
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-legacy-gold/10 flex items-center justify-center text-legacy-gold">
                        <Activity className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Synthesized Resonance</span>
                </div>
                <p className="font-serif text-3xl md:text-4xl italic leading-tight text-foreground mb-10 max-w-2xl">
                    "{quote || 'Synchronizing with your neural bank...'}"
                </p>
                <div className="flex gap-4">
                    <Button onClick={handleListen} disabled={isSpeaking} className="bg-foreground text-background h-14 px-8 rounded-2xl font-black uppercase text-[10px] tracking-widest gap-2 shadow-lg">
                        {isSpeaking ? <StopCircle className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        {isSpeaking ? 'Halting Audio' : 'Play Timbre'}
                    </Button>
                    <button onClick={() => onNavigate(ViewState.LEGACY_EXPLORER)} className="p-4 rounded-2xl bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white transition-all shadow-sm hover:shadow-md flex items-center gap-2 font-bold text-xs uppercase tracking-widest">
                        <Sparkles className="w-5 h-5" /> Explore Universe
                    </button>
                </div>
            </motion.div>

            {/* Neural Modules (Feature Grid) */}
            <div className="mb-12">
                <h3 className="text-xs font-black uppercase tracking-[0.4em] text-muted-foreground mb-6 px-2">Neural Modules</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { id: ViewState.LIVE_AVATAR, label: 'Interview', icon: Mic, color: 'text-rose-500', bg: 'bg-rose-500/10' },
                        { id: ViewState.JOURNAL_MAPS, label: 'Life Map', icon: Map, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                        { id: ViewState.MEMORY_CAPSULES, label: 'Time Capsule', icon: Hourglass, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                        { id: ViewState.VEO_STUDIO, label: 'Motion', icon: Film, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                    ].map((item) => (
                        <button 
                            key={item.id}
                            onClick={() => onNavigate(item.id)}
                            className="bg-card border border-border p-6 rounded-[2rem] flex flex-col items-center justify-center gap-3 shadow-soft hover:-translate-y-1 hover:shadow-lg transition-all group"
                        >
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${item.bg} ${item.color} group-hover:scale-110 transition-transform`}>
                                <item.icon className="w-6 h-6" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground group-hover:text-foreground">{item.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Proactive Agent Proxy Activities */}
            <AnimatePresence>
                {agentActivities.length > 0 && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mb-12">
                        <div className="bg-slate-900 border border-white/5 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-[0.05]">
                                <BrainCircuit className="w-32 h-32 text-primary" />
                            </div>
                            <h3 className="text-xs font-black uppercase tracking-[0.4em] text-primary flex items-center gap-3 mb-8">
                                <Sparkles className="w-5 h-5 animate-pulse" /> Shadow Ghost Drafts
                            </h3>
                            <div className="space-y-4">
                                {agentActivities.map(activity => (
                                    <div key={activity.id} className="bg-white/[0.03] p-8 rounded-3xl border border-white/5 backdrop-blur-xl">
                                        <p className="text-xl font-serif italic text-white/90 mb-8 leading-relaxed">"{activity.content}"</p>
                                        <div className="flex gap-4">
                                            <Button onClick={() => agentService.approveActivity(activity.id)} className="flex-1 bg-white text-slate-950 font-black h-14 hover:bg-legacy-gold transition-all">Authorize Presence</Button>
                                            <button onClick={() => agentService.rejectActivity(activity.id)} className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center hover:bg-rose-500/20 transition-colors"><X className="w-6 h-6 text-white/40" /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Fragments Timeline */}
            <div className="space-y-6">
                <div className="flex justify-between items-center mb-6 px-2">
                    <h3 className="text-xs font-black uppercase tracking-[0.4em] text-muted-foreground">Recent Fragments</h3>
                    <button onClick={() => onNavigate(ViewState.JOURNAL)} className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-1 hover:underline">Explore Vault <ChevronRight className="w-3 h-3" /></button>
                </div>
                
                {feed.length === 0 ? (
                    <div className="py-24 text-center bg-muted/20 rounded-[3rem] border-2 border-dashed border-border flex flex-col items-center">
                        <Database className="w-12 h-12 text-muted-foreground/30 mb-4" />
                        <p className="text-xs font-black uppercase tracking-widest opacity-40">Identity Cache Empty</p>
                    </div>
                ) : (
                    feed.slice(0, 3).map((item) => (
                        <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                            <Card className="border border-border shadow-soft bg-card/50 backdrop-blur-sm rounded-[2.5rem] hover:border-primary/20 transition-all cursor-pointer overflow-hidden" onClick={() => onNavigate(ViewState.JOURNAL)}>
                                <CardContent className="p-8">
                                    <div className="flex items-center gap-6">
                                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${item.type === 'journal' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-purple-500/10 text-purple-600'}`}>
                                            {item.type === 'journal' ? <MapPin className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-xl font-serif text-foreground tracking-tight">{item.title}</h4>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mt-1 opacity-60">{item.subtitle}</p>
                                        </div>
                                    </div>
                                    {item.content && <p className="mt-6 text-base text-muted-foreground line-clamp-2 italic font-serif leading-relaxed opacity-80">"{item.content}"</p>}
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))
                )}
            </div>
        </PageTransition>
    );
};

export default HomeFeed;
