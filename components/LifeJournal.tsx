
import React, { useState, useEffect } from 'react';
import { Map, List, Calendar as CalendarIcon, MapPin, Plus, X, BookPlus, Sparkles, Search, Trash2, Volume2, BrainCircuit, Loader2, PenTool, Share2, Copy, ExternalLink, Twitter, Linkedin, Instagram } from 'lucide-react';
import JournalMaps from './JournalMaps';
import StorageService, { ProfileService, PersonaTrainingService } from '../services/storageService';
import { JournalEntry } from '../types';
import MemoryCapsules from './MemoryCapsules';
import { semanticSearchJournal, generateSocialPost } from '../services/geminiService';
import { motion, AnimatePresence } from 'framer-motion';

declare var Toastify: any;

const LifeJournal: React.FC = () => {
    const [viewMode, setViewMode] = useState<'list' | 'map' | 'capsules'>('list');
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isNeuralSearching, setIsNeuralSearching] = useState(false);
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [semanticResults, setSemanticResults] = useState<string[] | null>(null);

    // Social Sharing State
    const [sharingEntry, setSharingEntry] = useState<JournalEntry | null>(null);
    const [generatedPost, setGeneratedPost] = useState('');
    const [isGeneratingPost, setIsGeneratingPost] = useState(false);
    const [selectedPlatform, setSelectedPlatform] = useState('twitter');

    useEffect(() => { loadEntries(); }, []);

    const loadEntries = async () => {
        const rawEntries = StorageService.Journal.getAll();
        const hydratedEntries = await Promise.all(rawEntries.map(async (entry) => {
            return await StorageService.Journal.hydrateMedia(entry);
        }));
        setEntries(hydratedEntries);
    };

    const handleNeuralSearch = async () => {
        if (!searchQuery.trim()) { setSemanticResults(null); return; }
        setIsNeuralSearching(true);
        try {
            const results = await semanticSearchJournal(entries, searchQuery);
            setSemanticResults(results);
        } catch (e) {
            console.error(e);
            setSemanticResults(null);
        } finally {
            setIsNeuralSearching(false);
        }
    };

    const handleSaveManualEntry = async () => {
        if (!newTitle || !newContent) return;
        await StorageService.Journal.add({ id: Date.now().toString(), title: newTitle, content: newContent, date: new Date().toLocaleDateString(), timestamp: Date.now() });
        setNewTitle(''); setNewContent(''); setShowAddModal(false); loadEntries();
        if (typeof Toastify !== 'undefined') Toastify({ text: "Entry Saved to Vault", style: { background: "#10b981" } }).showToast();
    };

    const handleDeleteEntry = async (id: string) => {
        if(confirm("Permanently delete this memory? This action cannot be undone.")) { 
            await StorageService.Journal.delete(id); 
            loadEntries(); 
        }
    };

    const handleGenerateSocial = async () => {
        if (!sharingEntry) return;
        setIsGeneratingPost(true);
        try {
            const profile = ProfileService.getProfile();
            const training = PersonaTrainingService.getAllResponses();
            const post = await generateSocialPost(profile, training, undefined, sharingEntry, selectedPlatform);
            setGeneratedPost(post);
        } catch (e) {
            if (typeof Toastify !== 'undefined') Toastify({ text: "Draft Generation Failed", style: { background: "#ef4444" } }).showToast();
        } finally {
            setIsGeneratingPost(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedPost);
        if (typeof Toastify !== 'undefined') Toastify({ text: "Copied to Clipboard", style: { background: "#10b981" } }).showToast();
    };

    const filteredEntries = entries.filter(e => {
        if (semanticResults) return semanticResults.includes(e.id);
        return e.title.toLowerCase().includes(searchQuery.toLowerCase()) || e.content.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return (
        <div className="max-w-5xl mx-auto pb-40 h-full flex flex-col relative px-4">
             {/* Add Entry Modal */}
             <AnimatePresence>
                {showAddModal && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4"
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className="bg-white dark:bg-slate-900 border border-border rounded-[2.5rem] w-full max-w-xl shadow-2xl overflow-hidden p-8 sm:p-10 relative"
                        >
                            <button onClick={() => setShowAddModal(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-muted transition-colors"><X className="w-6 h-6 text-muted-foreground" /></button>
                            
                            <h3 className="font-bold text-3xl font-serif mb-2">New Entry</h3>
                            <p className="text-muted-foreground text-sm mb-8 font-medium">Capture a moment in time.</p>
                            
                            <input 
                                type="text" 
                                value={newTitle} 
                                onChange={(e) => setNewTitle(e.target.value)} 
                                placeholder="Give it a title..." 
                                className="w-full bg-transparent border-b-2 border-border px-0 py-4 text-xl font-bold outline-none focus:border-primary transition-colors placeholder:text-muted-foreground/50 mb-6" 
                            />
                            <textarea 
                                value={newContent} 
                                onChange={(e) => setNewContent(e.target.value)} 
                                placeholder="What's on your mind today?" 
                                className="w-full h-48 bg-muted/30 border border-border rounded-2xl px-6 py-5 resize-none outline-none focus:ring-4 focus:ring-primary/5 transition-all text-lg leading-relaxed font-serif italic" 
                            />
                            
                            <div className="flex gap-4 mt-8">
                                <button onClick={handleSaveManualEntry} disabled={!newTitle || !newContent} className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-50">
                                    <BookPlus className="w-5 h-5" /> Save Memory
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
             </AnimatePresence>

             {/* Share Modal */}
             <AnimatePresence>
                {sharingEntry && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[60] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4"
                        onClick={() => setSharingEntry(null)}
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className="bg-card border border-border rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden p-8 relative"
                            onClick={e => e.stopPropagation()}
                        >
                            <button onClick={() => setSharingEntry(null)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-muted transition-colors"><X className="w-6 h-6" /></button>
                            
                            <h3 className="font-bold text-2xl font-serif mb-6 flex items-center gap-3"><Share2 className="w-6 h-6 text-primary" /> Social Draft</h3>
                            
                            <div className="flex bg-muted p-1 rounded-xl mb-6">
                                <button onClick={() => setSelectedPlatform('twitter')} className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${selectedPlatform === 'twitter' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Twitter</button>
                                <button onClick={() => setSelectedPlatform('linkedin')} className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${selectedPlatform === 'linkedin' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>LinkedIn</button>
                                <button onClick={() => setSelectedPlatform('instagram')} className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${selectedPlatform === 'instagram' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Instagram</button>
                            </div>

                            <div className="bg-muted/30 rounded-2xl p-6 border border-border mb-6 min-h-[150px] relative">
                                {isGeneratingPost ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                                        <Loader2 className="w-8 h-8 animate-spin mb-2" />
                                        <span className="text-xs font-bold uppercase tracking-widest">Drafting...</span>
                                    </div>
                                ) : (
                                    <textarea 
                                        value={generatedPost || "Select a platform and generate a draft based on this memory."}
                                        onChange={e => setGeneratedPost(e.target.value)}
                                        className="w-full h-full bg-transparent outline-none resize-none font-serif text-lg leading-relaxed text-foreground"
                                    />
                                )}
                            </div>

                            <div className="flex gap-3">
                                <button onClick={handleGenerateSocial} disabled={isGeneratingPost} className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl font-bold text-sm uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2">
                                    <Sparkles className="w-4 h-4" /> Generate Draft
                                </button>
                                {generatedPost && (
                                    <button onClick={copyToClipboard} className="px-6 bg-muted hover:bg-muted/80 text-foreground py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                                        <Copy className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
             </AnimatePresence>

             <header className="mb-8 pt-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                    <div>
                        <h2 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-serif tracking-tight">Life Journal</h2>
                        <p className="text-slate-500 mt-2 text-sm font-bold uppercase tracking-widest">Your Private Chronicle</p>
                    </div>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-border shadow-inner w-full md:w-auto">
                        {(['list', 'map', 'capsules'] as const).map(m => (
                            <button key={m} onClick={() => setViewMode(m)} className={`flex-1 md:flex-none px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider capitalize transition-all ${viewMode === m ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white scale-105' : 'text-slate-500 hover:text-foreground'}`}>{m}</button>
                        ))}
                    </div>
                </div>

                {viewMode === 'list' && (
                    <div className="relative group">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <input 
                            type="text" 
                            placeholder="Search your memories (e.g. 'That trip to Paris')..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); if(!e.target.value) setSemanticResults(null); }}
                            onKeyDown={(e) => e.key === 'Enter' && handleNeuralSearch()}
                            className="w-full bg-white dark:bg-slate-900 border border-border rounded-2xl pl-14 pr-16 py-5 outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium text-lg shadow-sm focus:shadow-md"
                        />
                        <button 
                            onClick={handleNeuralSearch}
                            disabled={isNeuralSearching || !searchQuery}
                            className="absolute right-3 top-3 bottom-3 aspect-square rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white flex items-center justify-center hover:bg-primary hover:text-white transition-all active:scale-95 disabled:opacity-50"
                        >
                            {isNeuralSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <BrainCircuit className="w-5 h-5" />}
                        </button>
                    </div>
                )}
            </header>

            <div className="flex-1 overflow-y-auto pr-1 scrollbar-hide min-h-[500px]">
                {viewMode === 'map' && <JournalMaps />}
                {viewMode === 'capsules' && <MemoryCapsules />}
                {viewMode === 'list' && (
                    <div className="max-w-4xl mx-auto space-y-8 py-4">
                        {filteredEntries.length === 0 ? (
                            <div className="text-center py-32 flex flex-col items-center opacity-60">
                                <div className="w-24 h-24 bg-muted/30 rounded-full flex items-center justify-center mb-6">
                                    <PenTool className="w-10 h-10 text-muted-foreground" />
                                </div>
                                <h3 className="text-2xl font-bold font-serif text-foreground">Blank Pages</h3>
                                <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground mt-2 mb-8">Start writing your history today.</p>
                                <button onClick={() => setShowAddModal(true)} className="text-primary font-bold hover:underline">Create First Entry</button>
                            </div>
                        ) : (
                            filteredEntries.map((entry, i) => (
                                <motion.div 
                                    key={entry.id} 
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="bg-card p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] shadow-sm border border-border hover:shadow-xl hover:-translate-y-1 transition-all group relative"
                                >
                                    <div className="flex justify-between items-start mb-6">
                                        <span className="text-[10px] font-black text-primary bg-primary/5 px-4 py-2 rounded-full uppercase tracking-widest border border-primary/10">{entry.date}</span>
                                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button 
                                                onClick={() => { setSharingEntry(entry); setGeneratedPost(''); }} 
                                                className="p-3 text-slate-300 hover:text-primary hover:bg-primary/10 rounded-full transition-all"
                                                title="Share Memory"
                                            >
                                                <Share2 className="w-5 h-5" />
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteEntry(entry.id)} 
                                                className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-full transition-all"
                                                title="Delete Entry"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                    <h3 className="font-bold text-xl md:text-3xl text-foreground mb-6 font-serif leading-tight">{entry.title}</h3>
                                    <div className="text-muted-foreground text-base md:text-lg leading-loose whitespace-pre-wrap font-serif italic pl-4 md:pl-6 border-l-2 border-legacy-gold/20">
                                        {entry.content}
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                )}
            </div>
            
            {viewMode === 'list' && (
                <button 
                    onClick={() => setShowAddModal(true)} 
                    className="fixed bottom-32 right-6 md:right-10 w-16 h-16 rounded-[1.5rem] bg-primary text-primary-foreground shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] flex items-center justify-center hover:scale-110 active:scale-90 transition-all z-30 group"
                >
                    <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" />
                </button>
            )}
        </div>
    );
};

export default LifeJournal;
