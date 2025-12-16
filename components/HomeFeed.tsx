import React, { useEffect, useState } from 'react';
import { Sparkles, MapPin, Lock, MessageSquare, Calendar, Play, MoreHorizontal, Smile, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import StorageService from '../services/storageService';
import { FeedItem, UserProfileData, FamilyMember, ViewState } from '../types';
import { Card, CardContent, PageTransition } from './ui';
import { SkeletonHomeFeed } from './Skeleton';
import toast from '../lib/toast';

interface HomeFeedProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
}

const HomeFeed: React.FC<HomeFeedProps> = ({ userProfile, onNavigate }) => {
    const [feed, setFeed] = useState<FeedItem[]>([]);
    const [quote, setQuote] = useState('');
    const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    useEffect(() => {
        const loadData = async () => {
            try {
                setIsLoading(true);
                setFeed(StorageService.Feed.getFeed());
                setFamilyMembers(StorageService.Family.getAll());
                
                // Quote logic
                const today = new Date().toDateString();
                const storedQuote = localStorage.getItem('ilive_daily_quote');
                const storedDate = localStorage.getItem('ilive_daily_quote_date');
                if (storedQuote && storedDate === today) {
                    setQuote(storedQuote);
                } else {
                    const q = "The legacy you leave is the life you lead.";
                    setQuote(q);
                    localStorage.setItem('ilive_daily_quote', q);
                    localStorage.setItem('ilive_daily_quote_date', today);
                }
            } catch (error) {
                toast.error('Failed to load feed data');
                console.error('Feed load error:', error);
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, []);

    if (isLoading) {
        return <SkeletonHomeFeed />;
    }

    return (
        <PageTransition>
            {/* Header */}
            <div className="mb-6 pt-2">
                <h1 className="text-3xl font-serif font-bold text-foreground">
                    Hello, <span className="text-primary">{userProfile.name.split(' ')[0]}</span>
                </h1>
                <p className="text-muted-foreground text-sm">Let's continue your story.</p>
            </div>

            {/* Daily Insight Card */}
            <motion.div 
                whileTap={{ scale: 0.98 }}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-xl mb-8"
            >
                <div className="absolute top-0 right-0 w-32 h-32 bg-legacy-gold/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                
                <div className="flex items-center gap-2 mb-4 opacity-80">
                    <Sparkles className="w-4 h-4 text-legacy-gold" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Daily Insight</span>
                </div>
                
                <p className="font-serif text-xl italic leading-relaxed mb-6 opacity-90">
                    "{quote || 'Loading insight...'}"
                </p>
                
                <div className="flex gap-3">
                    <button className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full text-sm font-medium hover:bg-white/20 transition-colors backdrop-blur-md">
                        <Play className="w-4 h-4 fill-current" /> Listen
                    </button>
                    <button 
                        onClick={() => onNavigate(ViewState.JOURNAL)}
                        className="flex items-center gap-2 bg-transparent border border-white/20 px-4 py-2 rounded-full text-sm font-medium hover:bg-white/5 transition-colors"
                    >
                        <Smile className="w-4 h-4" /> Reflect
                    </button>
                </div>
            </motion.div>

            {/* Family Stories (Instagram Style) */}
            <div className="mb-8 overflow-x-auto scrollbar-hide -mx-4 px-4">
                <div className="flex gap-4 min-w-max">
                    <div className="flex flex-col items-center gap-2" onClick={() => onNavigate(ViewState.PROFILE)}>
                         <div className="w-16 h-16 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted/30">
                            <Plus className="w-6 h-6 text-muted-foreground" />
                         </div>
                         <span className="text-xs font-medium text-muted-foreground">Add</span>
                    </div>
                    {familyMembers.map(m => (
                        <div key={m.id} className="flex flex-col items-center gap-2">
                            <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-tr from-legacy-gold to-transparent">
                                <img src={m.avatar} alt={m.name} className="w-full h-full rounded-full border-2 border-background object-cover" />
                            </div>
                            <span className="text-xs font-medium">{m.name.split(' ')[0]}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Feed */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Recent Activity</h3>
                {feed.length === 0 ? (
                     <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-2xl">
                        <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No activity yet.</p>
                     </div>
                ) : (
                    feed.map((item) => (
                        <Card key={item.id} className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
                            <CardContent className="p-5">
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                            item.type === 'journal' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' : 
                                            item.type === 'capsule' ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' : 
                                            'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                                        }`}>
                                            {item.type === 'journal' ? <MapPin className="w-5 h-5" /> : item.type === 'capsule' ? <Lock className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-base">{item.title}</h4>
                                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                <Calendar className="w-3 h-3" /> {item.subtitle}
                                            </span>
                                        </div>
                                    </div>
                                    <button className="text-muted-foreground"><MoreHorizontal className="w-5 h-5" /></button>
                                </div>
                                {item.content && (
                                    <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed pl-13 border-l-2 border-border pl-4 ml-4">
                                        {item.content}
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </PageTransition>
    );
};

export default HomeFeed;