
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Mic, BookOpen, Star, Sparkles, X, Loader2, ArrowLeft, History, Heart } from 'lucide-react';
import { ViewState, JournalEntry } from '../types';
import StorageService from '../services/storageService';
import { generateSpeech, playPCMData } from '../services/geminiService';

const EPOCHS = [
    { id: 'early', title: 'The Foundations', period: 'Birth – 12 Years', prompt: "Tell me about the smell of your childhood home. What was the first place you felt truly safe?", icon: Star },
    { id: 'youth', title: 'The Awakening', period: '13 – 21 Years', prompt: "Describe your first rebellion. What song defines your teenage years?", icon: Sparkles },
    { id: 'prime', title: 'The Horizon', period: '22 – 45 Years', prompt: "What was the greatest risk you took that changed your life trajectory? Who was your anchor?", icon: History },
    { id: 'wisdom', title: 'The Reflection', period: '46+ Years', prompt: "If you could tell your 20-year-old self one thing, what would it be? What legacy are you building now?", icon: Heart }
];

const LifeReview: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [activeEpoch, setActiveEpoch] = useState<string | null>(null);
    const [answer, setAnswer] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [completed, setCompleted] = useState<string[]>([]);

    useEffect(() => {
        const journal = StorageService.Journal.getAll();
        const foundEpochs = EPOCHS.filter(e => journal.some(j => j.title.includes(e.title))).map(e => e.id);
        setCompleted(foundEpochs);
    }, []);

    const handleSave = async () => {
        const epoch = EPOCHS.find(e => e.id === activeEpoch);
        if (!epoch || !answer.trim()) return;

        setIsSaving(true);
        const entry: JournalEntry = {
            id: `epoch-${epoch.id}-${Date.now()}`,
            title: `Life Review: ${epoch.title}`,
            content: answer,
            date: new Date().toLocaleDateString(),
            timestamp: Date.now()
        };

        await StorageService.Journal.add(entry);
        setCompleted([...completed, epoch.id]);
        setAnswer('');
        setActiveEpoch(null);
        setIsSaving(false);
        if (typeof window.Toastify !== 'undefined') window.Toastify({ text: "Temporal Node Archived", style: { background: "#10b981" } }).showToast();
    };

    return (
        <div className="min-h-screen bg-background text-foreground p-8 animate-fade-in relative selection:bg-legacy-gold/30">
            <header className="max-w-4xl mx-auto mb-16 flex items-center justify-between">
                <button onClick={onBack} className="p-3 rounded-full hover:bg-muted transition-colors"><ArrowLeft /></button>
                <div className="text-center">
                    <h2 className="text-4xl font-black font-serif tracking-tight">Temporal Review</h2>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-legacy-gold mt-1">Guided Life Architecture</p>
                </div>
                <div className="w-10"></div>
            </header>

            <main className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
                {EPOCHS.map((epoch, i) => {
                    const isDone = completed.includes(epoch.id);
                    return (
                        <motion.button
                            key={epoch.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            onClick={() => !isDone && setActiveEpoch(epoch.id)}
                            className={`group p-10 rounded-[3rem] border-2 text-left relative overflow-hidden transition-all ${isDone ? 'border-emerald-500/20 bg-emerald-500/5 cursor-default' : 'border-border bg-card hover:border-primary hover:shadow-2xl'}`}
                        >
                            <div className="absolute top-0 right-0 p-8 opacity-[0.05] group-hover:scale-110 transition-transform">
                                <epoch.icon className="w-32 h-32" />
                            </div>
                            <div className="relative z-10">
                                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-muted-foreground mb-4 block">Stage 0{i + 1}</span>
                                <h3 className="text-3xl font-black font-serif mb-2">{epoch.title}</h3>
                                <p className="text-sm font-bold text-legacy-gold uppercase tracking-widest mb-6">{epoch.period}</p>
                                {isDone ? (
                                    <div className="flex items-center gap-2 text-emerald-500 font-black uppercase text-[10px] tracking-widest">
                                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div> Node Secured
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground leading-relaxed italic text-lg line-clamp-2">"{epoch.prompt}"</p>
                                )}
                            </div>
                        </motion.button>
                    );
                })}
            </main>

            <AnimatePresence>
                {activeEpoch && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex items-center justify-center p-6"
                    >
                        <div className="max-w-2xl w-full bg-card border border-border rounded-[3rem] p-12 shadow-2xl relative">
                            <button onClick={() => setActiveEpoch(null)} className="absolute top-8 right-8 p-2 hover:bg-muted rounded-full transition-colors"><X /></button>
                            <span className="text-primary font-black uppercase tracking-[0.3em] text-[10px] mb-8 block">Active Recall Protocol</span>
                            <h3 className="text-4xl font-black font-serif mb-10 leading-tight">
                                {EPOCHS.find(e => e.id === activeEpoch)?.prompt}
                            </h3>
                            <textarea
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                                placeholder="Pour your memories here..."
                                className="w-full h-64 bg-muted/20 border border-border rounded-3xl p-8 text-xl font-serif italic outline-none focus:ring-4 focus:ring-primary/10 transition-all resize-none mb-10"
                            />
                            <div className="flex justify-end">
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving || !answer.trim()}
                                    className="bg-primary text-primary-foreground h-16 px-12 rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-3 disabled:opacity-50"
                                >
                                    {isSaving ? <Loader2 className="animate-spin" /> : <Mic className="w-4 h-4" />}
                                    Archive Experience
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LifeReview;
