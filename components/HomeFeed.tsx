
import React, { useEffect, useState } from 'react';
import { Quote, Sparkles, MapPin, Lock, MessageSquare, Clock, Calendar, Volume2, StopCircle, Play, MoreHorizontal, Smile, Plus, Mic, Video, Image as ImageIcon, BrainCircuit, Heart, ShieldCheck, Database, HardDrive, Bell } from 'lucide-react';
import { motion } from 'framer-motion';
import StorageService from '../services/storageService';
import { generateDailyQuote, generateSpeech, playPCMData } from '../services/geminiService';
import { FeedItem, UserProfileData, FamilyMember, ViewState } from '../types';
import { Card, CardContent, Button, PageTransition } from './ui';

interface HomeFeedProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
}

const FALLBACK_QUOTES = [
    "The legacy you leave is the life you lead.",
    "Your story is the greatest inheritance you can give.",
    "Memories are the architecture of our identity.",
    "Every day is a page in the book of your life.",
    "What you leave behind is not engraved in stone, but woven into others."
];

const HomeFeed: React.FC<HomeFeedProps> = ({ userProfile, onNavigate }) => {
    const [feed, setFeed] = useState<FeedItem[]>([]);
    const [quote, setQuote] = useState('');
    const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
    const [isSpeaking, setIsSpeaking] = useState(false);
    
    useEffect(() => {
        setFeed(StorageService.Feed.getFeed());
        setFamilyMembers(StorageService.Family.getAll());
        
        const loadQuote = async () => {
            const today = new Date().toDateString();
            const storedQuote = localStorage.getItem('ilive_daily_quote');
            const storedDate = localStorage.getItem('ilive_daily_quote_date');
            
            if (storedQuote && storedDate === today) {
                setQuote(storedQuote);
            } else {
                try {
                    const q = await generateDailyQuote(userProfile.personality?.archetype || 'Visionary', userProfile.name);
                    setQuote(q);
                    localStorage.setItem('ilive_daily_quote', q);
                    localStorage.setItem('ilive_daily_quote_date', today);
                } catch (e) {
                    const randomQuote = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
                    setQuote(randomQuote);
                }
            }
        };
        loadQuote();
    }, [userProfile]);

    const handleListen = async () => {
        if (isSpeaking) return;
        setIsSpeaking(true);
        try {
            const audioData = await generateSpeech(quote, userProfile.voicePreference?.voiceId || 'Zephyr');
            const source = await playPCMData(audioData);
            source.onended = () => setIsSpeaking(false);
        } catch (e) {
            setIsSpeaking(false);
        }
    };

    return (
        <PageTransition className="max-w-4xl mx-auto px-6">
            <header className="mb-10 flex justify-between items-start">
                <div>
                    <h1 className="text-4xl font-serif font-bold text-foreground leading-tight">
                        Good day, <span className="text-legacy-gold italic">{userProfile.name.split(' ')[0]}</span>
                    </h1>
                    <p className="text-muted-foreground text-sm mt-1 font-medium tracking-wide">Vault synchronization complete • Adaptive encryption active</p>
                </div>
                <div className="flex items-center gap-4">
                    <button className="p-3 bg-muted rounded-2xl hover:bg-muted/80 transition-all relative">
                        <Bell className="w-5 h-5 text-muted-foreground" />
                        <span className="absolute top-3 right-3 w-2 h-2 bg-red-500 rounded-full border-2 border-background"></span>
                    </button>
                    <div 
                        className="w-12 h-12 rounded-2xl border-2 border-border p-0.5 group cursor-pointer hover:border-legacy-gold transition-all" 
                        onClick={() => onNavigate(ViewState.PROFILE)}
                    >
                        <img 
                            src={userProfile.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${userProfile.name}`} 
                            className="w-full h-full rounded-[14px] object-cover" 
                        />
                    </div>
                </div>
            </header>

            {/* Quick Capture Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                {[
                    { icon: Mic, label: 'Interview', color: 'text-rose-500', bg: 'bg-rose-50/50', view: ViewState.LIVE_AVATAR },
                    { icon: Video, label: 'Motion', color: 'text-blue-500', bg: 'bg-blue-50/50', view: ViewState.VEO_STUDIO },
                    { icon: ImageIcon, label: 'Visuals', color: 'text-amber-500', bg: 'bg-amber-50/50', view: ViewState.IMAGE_STUDIO },
                    { icon: Heart, label: 'Reflect', color: 'text-teal-500', bg: 'bg-teal-50/50', view: ViewState.THERAPY_BOT },
                ].map((action, i) => (
                    <motion.button 
                        key={i} 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onNavigate(action.view)}
                        className={`p-6 rounded-[2rem] border border-border bg-card shadow-soft flex flex-col items-center gap-4 group transition-all hover:border-primary/50`}
                    >
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${action.bg} ${action.color}`}>
                            <action.icon className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{action.label}</span>
                    </motion.button>
                ))}
            </div>

            {/* Daily Wisdom - Featured Component */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative overflow-hidden rounded-[3rem] bg-slate-950 p-10 text-white shadow-2xl mb-12 border border-white/5"
            >
                <div className="absolute top-0 right-0 w-64 h-64 bg-legacy-gold/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
                
                <div className="flex items-center gap-3 mb-8">
                    <div className="w-8 h-8 rounded-full bg-legacy-gold/20 flex items-center justify-center text-legacy-gold">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Daily Insight</span>
                </div>
                
                <p className="font-serif text-3xl md:text-4xl italic leading-tight mb-10 opacity-90 tracking-tight max-w-2xl">
                    "{quote || 'Synchronizing with your consciousness...'}"
                </p>
                
                <div className="flex gap-4">
                    <button 
                        onClick={handleListen}
                        disabled={isSpeaking}
                        className="flex items-center gap-3 bg-white text-slate-900 px-8 py-4 rounded-2xl text-sm font-bold hover:bg-legacy-gold hover:text-white transition-all shadow-xl disabled:opacity-50"
                    >
                        {isSpeaking ? (
                            <span className="flex gap-1.5"><div className="w-1.5 h-4 bg-current animate-pulse"></div><div className="w-1.5 h-4 bg-current animate-pulse delay-75"></div><div className="w-1.5 h-4 bg-current animate-pulse delay-150"></div></span>
                        ) : (
                            <><Play className="w-4 h-4 fill-current" /> Listen to Voice</>
                        )}
                    </button>
                    <button 
                        onClick={() => onNavigate(ViewState.JOURNAL)}
                        className="flex items-center gap-3 bg-white/5 border border-white/10 px-8 py-4 rounded-2xl text-sm font-bold hover:bg-white/10 transition-colors backdrop-blur-md"
                    >
                        <Smile className="w-4 h-4" /> Log Reflection
                    </button>
                </div>
            </motion.div>

            {/* Health & Status Monitoring */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                {[
                    { icon: ShieldCheck, label: 'Vault Safety', status: 'Secured', color: 'text-emerald-500', bg: 'bg-emerald-50' },
                    { icon: Database, label: 'Neural Sync', status: 'Stable', color: 'text-blue-500', bg: 'bg-blue-50' },
                    { icon: HardDrive, label: 'Local Space', status: '94% Free', color: 'text-amber-500', bg: 'bg-amber-50' },
                ].map((item, i) => (
                    <Card key={i} className="border-border shadow-soft rounded-[2.2rem] bg-card/50 backdrop-blur-sm group hover:border-primary/30 transition-all">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.bg} ${item.color} shadow-sm`}>
                                <item.icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{item.label}</h4>
                                <p className="text-sm font-bold text-foreground mt-0.5">{item.status}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Inner Circle - Horizontal Scroll */}
            <section className="mb-14">
                <div className="flex items-center justify-between mb-6 px-1">
                    <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                        <Heart className="w-4 h-4 text-rose-500" /> Inner Circle
                    </h3>
                    <button onClick={() => onNavigate(ViewState.PROFILE)} className="text-xs font-bold text-primary hover:underline flex items-center gap-1.5">Manage <Plus className="w-3 h-3" /></button>
                </div>
                <div className="flex gap-6 overflow-x-auto scrollbar-hide pb-4 snap-x">
                    <div className="snap-center flex flex-col items-center gap-4" onClick={() => onNavigate(ViewState.PROFILE)}>
                         <div className="w-24 h-24 rounded-[2.5rem] border-2 border-dashed border-muted flex items-center justify-center bg-muted/20 hover:bg-muted/40 transition-all cursor-pointer group">
                            <Plus className="w-8 h-8 text-muted-foreground group-hover:scale-110 transition-transform" />
                         </div>
                         <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Register</span>
                    </div>
                    {familyMembers.map(m => (
                        <div key={m.id} className="snap-center flex flex-col items-center gap-4 group cursor-default">
                            <div className="w-24 h-24 rounded-[2.5rem] p-1 bg-gradient-to-tr from-legacy-gold/40 to-transparent shadow-soft group-hover:shadow-xl transition-all group-hover:-translate-y-2">
                                <img src={m.avatar} className="w-full h-full rounded-[2.2rem] border-4 border-background object-cover" alt={m.name} />
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-800">{m.name.split(' ')[0]}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Timeline Stream */}
            <div className="space-y-6 pb-32">
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground px-1 mb-8">Recent Archives</h3>
                {feed.length === 0 ? (
                     <div className="text-center py-20 bg-card/30 rounded-[3rem] border border-dashed border-border flex flex-col items-center">
                        <MessageSquare className="w-12 h-12 text-muted-foreground/20 mb-6" />
                        <p className="text-sm text-muted-foreground font-bold uppercase tracking-widest">Vault is currently empty</p>
                        <button onClick={() => onNavigate(ViewState.JOURNAL)} className="mt-6 text-primary font-bold text-sm bg-primary/10 px-6 py-2.5 rounded-full hover:bg-primary/20 transition-all">Begin Recording</button>
                     </div>
                ) : (
                    feed.map((item, i) => (
                        <motion.div
                            key={item.id}
                            initial={{ opacity: 0, x: -10 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.05 }}
                        >
                            <Card className="border border-border shadow-soft bg-card/80 backdrop-blur-sm rounded-[2.5rem] overflow-hidden group hover:border-primary/50 transition-all">
                                <CardContent className="p-8">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-5">
                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${
                                                item.type === 'journal' ? 'bg-emerald-50 text-emerald-600' : 
                                                item.type === 'capsule' ? 'bg-amber-50 text-amber-600' : 
                                                'bg-blue-50 text-blue-600'
                                            }`}>
                                                {item.type === 'journal' ? <MapPin className="w-7 h-7" /> : item.type === 'capsule' ? <Lock className="w-7 h-7" /> : <MessageSquare className="w-7 h-7" />}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-xl font-serif">{item.title}</h4>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5" /> {item.subtitle}
                                                    </span>
                                                    <span className="w-1 h-1 bg-muted-foreground/30 rounded-full"></span>
                                                    <span className="text-[10px] text-primary font-bold uppercase tracking-widest">{item.type}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <button className="text-muted-foreground hover:text-foreground transition-colors p-2 hover:bg-muted rounded-full"><MoreHorizontal className="w-5 h-5" /></button>
                                    </div>
                                    {item.content && (
                                        <div className="pl-1 relative">
                                            <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-muted rounded-full"></div>
                                            <p className="text-base text-muted-foreground line-clamp-2 leading-relaxed pl-6 opacity-80 group-hover:opacity-100 transition-opacity font-serif italic">
                                                {item.content}
                                            </p>
                                        </div>
                                    )}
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
