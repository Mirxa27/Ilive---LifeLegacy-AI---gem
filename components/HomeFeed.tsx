
import React, { useEffect, useState } from 'react';
import { Sparkles, MapPin, Lock, Volume2, StopCircle, Mic, ImageIcon, BrainCircuit, ShieldCheck, Database, Zap, X, History, ChevronRight, Activity, ShieldAlert, Map, Hourglass, Film, Twitter, Linkedin, Instagram, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import StorageService from '../services/storageService';
import { generateDailyQuote, generateSpeech, playPCMData } from '../services/geminiService';
import { agentService, AgentActivity } from '../services/agentService';
import { FeedItem, UserProfileData, ViewState } from '../types';
import { Card, CardContent, PageTransition, Button, Badge } from './ui';

declare var Toastify: any;

interface HomeFeedProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
}

const HomeFeed: React.FC<HomeFeedProps> = ({ userProfile, onNavigate }) => {
    const [feed, setFeed] = useState<FeedItem[]>([]);
    const [quote, setQuote] = useState('');
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [legacyStrength, setLegacyStrength] = useState(0); 
    const [agentActivities, setAgentActivities] = useState<AgentActivity[]>([]);
    const [showSuccessionAlert, setShowSuccessionAlert] = useState(false);

    useEffect(() => {
        const refreshData = () => {
            setFeed(StorageService.Feed.getFeed());
            setLegacyStrength(StorageService.Fidelity.calculateFidelity());
            const settings = StorageService.Legacy.getSettings();
            setShowSuccessionAlert(!settings.isEnabled || !settings.executorEmail);
            setAgentActivities(agentService.getActivities().filter(a => a.status === 'pending'));
        };

        refreshData();
        agentService.start();
        
        const handleFidelityUpdate = () => refreshData();
        const handleActivityUpdate = () => {
             setAgentActivities(agentService.getActivities().filter(a => a.status === 'pending'));
        };

        window.addEventListener('fidelity-update', handleFidelityUpdate);
        window.addEventListener('agent-activity-update', handleActivityUpdate);

        // Load Quote logic
        const loadQuote = async () => {
            try {
                // Check if we have a quote for today cached
                const today = new Date().toDateString();
                const cachedQuote = localStorage.getItem('daily_quote');
                const cachedDate = localStorage.getItem('daily_quote_date');

                if (cachedQuote && cachedDate === today) {
                    setQuote(cachedQuote);
                } else {
                    const q = await generateDailyQuote(userProfile.personality?.archetype || 'Visionary', userProfile.name);
                    setQuote(q);
                    localStorage.setItem('daily_quote', q);
                    localStorage.setItem('daily_quote_date', today);
                }
            } catch (e) {
                setQuote("Your legacy is the love you leave behind.");
            }
        };
        loadQuote();

        return () => {
            window.removeEventListener('fidelity-update', handleFidelityUpdate);
            window.removeEventListener('agent-activity-update', handleActivityUpdate);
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

    const handleApproveActivity = (id: string) => {
        agentService.approveActivity(id);
        if (typeof Toastify !== 'undefined') Toastify({ text: "Action Authorized: Sharing Initiated", style: { background: "#10b981" } }).showToast();
    };

    const getPlatformIcon = (platform: string) => {
        switch(platform) {
            case 'twitter': return <Twitter className="w-4 h-4" />;
            case 'linkedin': return <Linkedin className="w-4 h-4" />;
            case 'instagram': return <Instagram className="w-4 h-4" />;
            default: return <Share2 className="w-4 h-4" />;
        }
    };

    return (
        <PageTransition className="max-w-4xl mx-auto px-4 sm:px-6 pb-40">
            <header className="mb-8 md:mb-10 flex flex-col sm:flex-row justify-between items-start gap-6 pt-6">
                <div className="w-full sm:w-auto">
                    <motion.h1 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-4xl sm:text-5xl font-black font-serif text-foreground leading-none tracking-tighter"
                    >
                        Good morning, <br/>
                        <span className="text-legacy-gold italic">{userProfile.name.split(' ')[0]}</span>
                    </motion.h1>
                    
                    <div className="flex items-center gap-4 mt-6">
                        <div className="flex-1 bg-muted/50 h-2 rounded-full overflow-hidden w-32 border border-black/5 dark:border-white/5">
                            <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: `${legacyStrength}%` }} 
                                transition={{ duration: 1.5, ease: "easeOut" }}
                                className="h-full bg-emerald-500"
                            />
                        </div>
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                           {legacyStrength}% Legacy Strength
                        </span>
                    </div>
                </div>
                
                <div className="hidden sm:block w-16 h-16 rounded-2xl overflow-hidden border-2 border-border p-1 group cursor-pointer shadow-lg hover:shadow-xl transition-all" onClick={() => onNavigate(ViewState.PROFILE)}>
                    <img src={userProfile.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${userProfile.name}`} className="w-full h-full rounded-xl object-cover transition-transform group-hover:scale-110" alt="Profile" />
                </div>
            </header>

            {/* Proactive Agent Proxy Activities */}
            <AnimatePresence>
                {agentActivities.length > 0 && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 10 }} 
                        animate={{ opacity: 1, scale: 1, y: 0 }} 
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="mb-8 md:mb-12"
                    >
                        <div className="bg-slate-900 border border-white/5 rounded-[2rem] md:rounded-[3rem] p-6 sm:p-10 shadow-2xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-8 opacity-[0.05] group-hover:opacity-[0.08] transition-opacity">
                                <BrainCircuit className="w-32 h-32 text-white" />
                            </div>
                            <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.4em] text-white flex items-center gap-3 mb-6 sm:mb-8">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div> Digital Proxy Active
                            </h3>
                            <div className="space-y-4 sm:space-y-6 relative z-10">
                                {agentActivities.map(activity => (
                                    <div key={activity.id} className="bg-white/[0.03] p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-white/10 backdrop-blur-xl">
                                        <div className="flex justify-between items-center mb-4">
                                            <div className="flex items-center gap-2 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-white/60">
                                                <div className="p-1.5 bg-white/10 rounded-lg">{getPlatformIcon(activity.platform)}</div>
                                                {activity.platform} Draft
                                            </div>
                                            {activity.contextSource && <Badge variant="outline" className="border-white/10 text-white/40">{activity.contextSource}</Badge>}
                                        </div>
                                        <p className="text-base sm:text-xl font-serif italic text-white/90 mb-6 sm:mb-8 leading-relaxed">"{activity.content}"</p>
                                        <div className="flex gap-3 sm:gap-4">
                                            <Button onClick={() => handleApproveActivity(activity.id)} className="flex-1 bg-white text-slate-950 hover:bg-emerald-400 hover:text-white border-none text-[10px] sm:text-xs uppercase tracking-widest h-10 sm:h-12">
                                                Authorize Post
                                            </Button>
                                            <Button size="icon" onClick={() => agentService.rejectActivity(activity.id)} className="bg-white/5 hover:bg-rose-500/20 hover:text-rose-500 text-white/60 border border-white/10 h-10 w-10 sm:h-12 sm:w-12 rounded-xl">
                                                <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Growth Loop: Succession Risk Alert */}
            <AnimatePresence>
                {showSuccessionAlert && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mb-8 overflow-hidden"
                    >
                        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-2xl md:rounded-3xl p-5 md:p-6 flex flex-col md:flex-row items-center gap-4 md:gap-6 shadow-sm">
                            <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/30">
                                <ShieldAlert className="w-5 h-5 md:w-6 md:h-6" />
                            </div>
                            <div className="flex-1 text-center md:text-left">
                                <h4 className="font-black text-rose-900 dark:text-rose-200 text-xs md:text-sm uppercase tracking-wider">Continuity Risk</h4>
                                <p className="text-[10px] md:text-xs text-rose-700 dark:text-rose-400 mt-1 leading-relaxed">
                                    You haven't assigned an Executor. If you lose access, your legacy vault could be locked forever.
                                </p>
                            </div>
                            <Button variant="destructive" size="sm" onClick={() => onNavigate(ViewState.PROFILE)} className="whitespace-nowrap rounded-xl font-bold shadow-md w-full md:w-auto">
                                Assign Executor
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Daily Resonance Card */}
            <motion.div 
                whileHover={{ y: -5 }}
                className="relative overflow-hidden rounded-[2rem] md:rounded-[3rem] bg-card border border-border p-6 sm:p-10 shadow-soft mb-8 md:mb-12 group transition-all"
            >
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-legacy-gold/5 rounded-full blur-[100px] group-hover:bg-legacy-gold/10 transition-colors duration-1000"></div>
                
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-legacy-gold/10 flex items-center justify-center text-legacy-gold">
                        <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Daily Insight</span>
                </div>
                
                <p className="font-serif text-xl sm:text-3xl md:text-4xl italic leading-tight text-foreground mb-8 md:mb-10 max-w-2xl">
                    "{quote || 'Connecting to your digital soul...'}"
                </p>
                
                <div className="flex flex-wrap gap-3 sm:gap-4">
                    <Button onClick={handleListen} disabled={isSpeaking} className="bg-foreground text-background h-12 sm:h-14 px-6 sm:px-8 rounded-2xl font-black uppercase text-[10px] tracking-widest gap-2 shadow-lg hover:scale-105 transition-transform flex-1 sm:flex-none">
                        {isSpeaking ? <StopCircle className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        {isSpeaking ? 'Stop' : 'Listen'}
                    </Button>
                    <button onClick={() => onNavigate(ViewState.LEGACY_EXPLORER)} className="h-12 sm:h-14 px-6 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all shadow-sm hover:shadow-md flex items-center gap-2 font-bold text-xs uppercase tracking-widest flex-1 sm:flex-none justify-center">
                        <Map className="w-4 h-4" /> Explore Map
                    </button>
                </div>
            </motion.div>

            {/* Features Grid */}
            <div className="mb-8 md:mb-12">
                <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.4em] text-muted-foreground mb-4 sm:mb-6 px-2 flex items-center gap-2">
                    <Database className="w-3 h-3 sm:w-4 sm:h-4" /> Core Modules
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {[
                        { id: ViewState.LIVE_AVATAR, label: 'Interview', sub: 'Voice Chat', icon: Mic, color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'hover:border-rose-500/30' },
                        { id: ViewState.JOURNAL_MAPS, label: 'Life Map', sub: 'Locations', icon: Map, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'hover:border-emerald-500/30' },
                        { id: ViewState.MEMORY_CAPSULES, label: 'Time Vault', sub: 'Future Msg', icon: Hourglass, color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'hover:border-purple-500/30' },
                        { id: ViewState.VEO_STUDIO, label: 'Cinema', sub: 'Video Gen', icon: Film, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'hover:border-blue-500/30' },
                    ].map((item) => (
                        <button 
                            key={item.id}
                            onClick={() => onNavigate(item.id)}
                            className={`bg-card border border-border p-4 sm:p-6 rounded-[1.5rem] sm:rounded-[2rem] flex flex-col items-center justify-center gap-3 sm:gap-4 shadow-sm hover:-translate-y-1 hover:shadow-lg transition-all group ${item.border}`}
                        >
                            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center ${item.bg} ${item.color} group-hover:scale-110 transition-transform shadow-inner`}>
                                <item.icon className="w-6 h-6 sm:w-7 sm:h-7" />
                            </div>
                            <div className="text-center">
                                <span className="block text-xs font-black uppercase tracking-widest text-foreground">{item.label}</span>
                                <span className="block text-[9px] sm:text-[10px] font-medium text-muted-foreground mt-1">{item.sub}</span>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Recent Timeline */}
            <div className="space-y-4 sm:space-y-6">
                <div className="flex justify-between items-center mb-4 sm:mb-6 px-2">
                    <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.4em] text-muted-foreground">Recent Memories</h3>
                    <button onClick={() => onNavigate(ViewState.JOURNAL)} className="text-[9px] sm:text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-1 hover:underline">
                        Open Journal <ChevronRight className="w-3 h-3" />
                    </button>
                </div>
                
                {feed.length === 0 ? (
                    <div className="py-16 sm:py-24 text-center bg-muted/20 rounded-[2rem] sm:rounded-[3rem] border-2 border-dashed border-border flex flex-col items-center opacity-60">
                        <Database className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground mb-4" />
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-muted-foreground">No memories recorded yet</p>
                        <Button variant="link" onClick={() => onNavigate(ViewState.JOURNAL)} className="mt-2 text-primary font-bold text-xs sm:text-sm">Start Writing</Button>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:gap-6">
                        {feed.slice(0, 3).map((item) => (
                            <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                                <Card className="border border-border shadow-soft bg-card/50 backdrop-blur-sm rounded-[2rem] sm:rounded-[2.5rem] hover:border-primary/20 hover:shadow-md transition-all cursor-pointer overflow-hidden group" onClick={() => onNavigate(ViewState.JOURNAL)}>
                                    <CardContent className="p-6 sm:p-8">
                                        <div className="flex items-center gap-4 sm:gap-6">
                                            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shadow-sm shrink-0 transition-transform group-hover:scale-110 ${item.type === 'journal' ? 'bg-emerald-500/10 text-emerald-600' : (item.type === 'system' ? 'bg-blue-500/10 text-blue-600' : 'bg-purple-500/10 text-purple-600')}`}>
                                                {item.type === 'journal' ? <MapPin className="w-5 h-5 sm:w-6 sm:h-6" /> : (item.type === 'system' ? <Share2 className="w-5 h-5 sm:w-6 sm:h-6" /> : <Lock className="w-5 h-5 sm:w-6 sm:h-6" />)}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="font-bold text-base sm:text-xl font-serif text-foreground tracking-tight truncate">{item.title}</h4>
                                                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-muted-foreground mt-1 opacity-60">{item.subtitle}</p>
                                            </div>
                                        </div>
                                        {item.content && <p className="mt-4 sm:mt-6 text-sm sm:text-base text-muted-foreground line-clamp-2 italic font-serif leading-relaxed opacity-80 pl-2 border-l-2 border-primary/20">"{item.content}"</p>}
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </PageTransition>
    );
};

export default HomeFeed;
