import React, { useEffect, useState } from 'react';
import { Quote, Plus, Calendar, Lock, MapPin, Smile, MessageSquare, UserPlus, Sparkles, Clock, MoreHorizontal } from 'lucide-react';
import StorageService, { FamilyService } from '../services/storageService';
import { generateDailyQuote } from '../services/geminiService';
import { FeedItem, UserProfileData, FamilyMember } from '../types';
import { ViewState } from '../types';

interface HomeFeedProps {
    userProfile: UserProfileData;
    onNavigate: (view: ViewState) => void;
}

const HomeFeed: React.FC<HomeFeedProps> = ({ userProfile, onNavigate }) => {
    const [feed, setFeed] = useState<FeedItem[]>([]);
    const [quote, setQuote] = useState('');
    const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
    const [loadingQuote, setLoadingQuote] = useState(true);

    useEffect(() => {
        setFeed(StorageService.Feed.getFeed());
        setFamilyMembers(StorageService.Family.getAll());
        
        // Load or Generate Daily Quote
        const loadQuote = async () => {
            setLoadingQuote(true);
            const today = new Date().toDateString();
            const storedQuote = localStorage.getItem('ilive_daily_quote');
            const storedDate = localStorage.getItem('ilive_daily_quote_date');

            if (storedQuote && storedDate === today) {
                setQuote(storedQuote);
            } else {
                // Generate new quote via Gemini
                const archetype = userProfile.personality?.archetype || 'The Visionary';
                const newQuote = await generateDailyQuote(archetype, userProfile.name);
                setQuote(newQuote);
                localStorage.setItem('ilive_daily_quote', newQuote);
                localStorage.setItem('ilive_daily_quote_date', today);
            }
            setLoadingQuote(false);
        };

        loadQuote();
    }, [userProfile]);

    const FamilyStory = ({ member }: { member: FamilyMember }) => (
        <div className="flex flex-col items-center gap-2 cursor-pointer group min-w-[72px]">
            <div className={`w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-legacy-gold to-slate-200 group-hover:scale-105 transition-transform relative shadow-sm`}>
                <div className="w-full h-full bg-white rounded-full p-[2px]">
                    <img 
                        src={member.avatar} 
                        alt={member.name} 
                        className="w-full h-full rounded-full object-cover bg-slate-50" 
                    />
                </div>
            </div>
            <span className="text-xs font-semibold text-slate-700 truncate max-w-[70px] text-center tracking-wide">{member.name.split(' ')[0]}</span>
        </div>
    );

    return (
        <div className="max-w-2xl mx-auto pb-20">
            {/* Header / Greeting */}
            <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h1 className="text-3xl font-serif font-bold text-slate-900">
                        Hello, <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-800 to-slate-600">{userProfile.name.split(' ')[0]}</span>.
                    </h1>
                    <p className="text-slate-500 mt-1 font-medium">Ready to continue your legacy today?</p>
                </div>
                <div className="hidden md:flex w-10 h-10 rounded-full bg-white shadow-soft items-center justify-center border border-slate-100">
                    <Sparkles className="w-5 h-5 text-legacy-gold" />
                </div>
            </div>

            {/* Daily Insight - Premium Card Design */}
            <div className="bg-legacy-dark rounded-2xl p-6 md:p-8 text-white shadow-card shadow-slate-900/10 mb-10 animate-fade-in relative overflow-hidden group">
                {/* Background decorative elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-legacy-gold/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-slate-700/30 rounded-full blur-3xl pointer-events-none translate-y-1/2 -translate-x-1/3"></div>
                
                <div className="relative z-10 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 mb-6">
                        <Sparkles className="w-3 h-3 text-legacy-gold" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-legacy-goldLight">Daily Insight</span>
                    </div>
                    
                    <h2 className={`text-xl md:text-3xl font-serif italic leading-relaxed mb-8 text-legacy-goldLight/90 drop-shadow-sm transition-opacity duration-500 ${loadingQuote ? 'opacity-50 blur-sm' : 'opacity-100'}`}>
                        {loadingQuote ? '"Generating insight..."' : `"${quote}"`}
                    </h2>
                    
                    <div className="flex justify-center">
                        <button 
                            onClick={() => onNavigate(ViewState.JOURNAL)}
                            className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors group/btn"
                        >
                            <Smile className="w-4 h-4 text-legacy-gold" />
                            <span>Reflect on this</span>
                            <span className="w-0 overflow-hidden group-hover/btn:w-auto transition-all duration-300 inline-block opacity-0 group-hover/btn:opacity-100 ml-1">in your journal</span>
                        </button>
                    </div>
                </div>
                
                {/* Border gradient */}
                <div className="absolute inset-0 border border-white/5 rounded-2xl pointer-events-none"></div>
            </div>

            {/* Stories / Family Circle */}
            <div className="mb-10">
                <div className="flex justify-between items-center mb-4 px-2">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Family Circle</h3>
                    <button onClick={() => onNavigate(ViewState.PROFILE)} className="text-xs font-semibold text-legacy-gold hover:text-amber-600 transition-colors">Manage</button>
                </div>
                
                <div className="overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4">
                    <div className="flex gap-5 min-w-max items-start">
                        {/* User Story */}
                        <div className="flex flex-col items-center gap-2 cursor-pointer relative" onClick={() => onNavigate(ViewState.PROFILE)}>
                             <div className="w-16 h-16 rounded-full p-[2px] bg-white border border-slate-200 shadow-md group hover:border-legacy-gold transition-colors relative">
                                <img src={userProfile.avatar || "https://api.dicebear.com/7.x/initials/svg?seed=User"} alt="Me" className="w-full h-full rounded-full object-cover" />
                                <div className="absolute bottom-0 right-0 bg-slate-900 text-white rounded-full p-1 border-2 border-white shadow-sm">
                                    <Plus className="w-3 h-3" />
                                </div>
                             </div>
                             <span className="text-xs font-bold text-slate-800">Your Story</span>
                        </div>
                        
                        {/* Family Members */}
                        {familyMembers.map(member => (
                            <FamilyStory key={member.id} member={member} />
                        ))}

                        {/* Add Family Button */}
                        <div className="flex flex-col items-center gap-2 cursor-pointer group" onClick={() => onNavigate(ViewState.PROFILE)}>
                            <div className="w-16 h-16 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center group-hover:border-slate-800 group-hover:bg-slate-50 transition-all">
                                <UserPlus className="w-6 h-6 text-slate-400 group-hover:text-slate-800" />
                            </div>
                            <span className="text-xs font-medium text-slate-400 group-hover:text-slate-600">Invite</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Feed */}
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-4 px-2">Timeline</h3>
            <div className="space-y-5">
                {feed.length === 0 ? (
                     <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <p className="text-slate-500 text-sm">No activity yet. Start your journal or add a memory.</p>
                     </div>
                ) : (
                    feed.map((item, idx) => (
                        <div key={item.id} className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-card transition-all duration-300 animate-slide-up border border-slate-100 group" style={{ animationDelay: `${idx * 50}ms` }}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${
                                        item.type === 'journal' ? 'bg-emerald-50 text-emerald-600' :
                                        item.type === 'capsule' ? 'bg-amber-50 text-amber-600' :
                                        'bg-slate-50 text-slate-600'
                                    }`}>
                                        {item.type === 'journal' ? <MapPin className="w-5 h-5" /> :
                                         item.type === 'capsule' ? <Lock className="w-5 h-5" /> :
                                         <MessageSquare className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-base leading-tight mb-1">{item.title}</h4>
                                        <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 uppercase tracking-wide">
                                            <Calendar className="w-3 h-3" />
                                            {item.subtitle}
                                        </p>
                                    </div>
                                </div>
                                <button className="text-slate-300 hover:text-slate-600 transition-colors">
                                    <MoreHorizontal className="w-5 h-5" />
                                </button>
                            </div>
                            
                            {item.content && (
                                <div className="relative">
                                    <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-slate-100 rounded-full"></div>
                                    <p className="text-slate-600 text-sm leading-7 pl-5 line-clamp-3 font-serif">
                                        {item.content}
                                    </p>
                                </div>
                            )}

                            <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {new Date(item.date).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default HomeFeed;