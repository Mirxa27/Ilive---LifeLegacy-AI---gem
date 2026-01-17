
import React, { useState, useEffect } from 'react';
import { Map, List, Calendar as CalendarIcon, MapPin, Plus, X, BookPlus, Sparkles, Search, Trash2, Volume2, BrainCircuit, Loader2 } from 'lucide-react';
import JournalMaps from './JournalMaps';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import MemoryCapsules from './MemoryCapsules';
import { semanticSearchJournal } from '../services/geminiService';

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
        if (typeof Toastify !== 'undefined') Toastify({ text: "Memory Archived", style: { background: "#10b981" } }).showToast();
    };

    const handleDeleteEntry = async (id: string) => {
        if(confirm("Erase this memory?")) { await StorageService.Journal.delete(id); loadEntries(); }
    };

    const filteredEntries = entries.filter(e => {
        if (semanticResults) return semanticResults.includes(e.id);
        return e.title.toLowerCase().includes(searchQuery.toLowerCase()) || e.content.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return (
        <div className="max-w-5xl mx-auto pb-40 h-full flex flex-col relative px-4">
             {showAddModal && (
                <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 border border-border rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-slide-up p-8">
                        <h3 className="font-bold text-2xl font-serif mb-6">Archive a Memory</h3>
                        <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Heading..." className="w-full bg-muted/50 border border-border rounded-xl px-4 py-3 mb-4" />
                        <textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Story..." className="w-full h-48 bg-muted/50 border border-border rounded-xl px-4 py-3 mb-6 resize-none" />
                        <button onClick={handleSaveManualEntry} className="w-full bg-primary text-primary-foreground py-4 rounded-xl font-bold flex items-center justify-center gap-2">Archive</button>
                        <button onClick={() => setShowAddModal(false)} className="w-full text-muted-foreground mt-4 text-xs font-bold uppercase tracking-widest">Cancel</button>
                    </div>
                </div>
             )}

             <header className="mb-10 pt-6">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-6 mb-8">
                    <div>
                        <h2 className="text-4xl font-black text-slate-900 dark:text-white font-serif">Life Journal</h2>
                        <p className="text-slate-500 mt-1 text-sm font-medium">Chronicle your journey through time.</p>
                    </div>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-border">
                        {(['list', 'map', 'capsules'] as const).map(m => (
                            <button key={m} onClick={() => setViewMode(m)} className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider capitalize ${viewMode === m ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500'}`}>{m}</button>
                        ))}
                    </div>
                </div>

                {viewMode === 'list' && (
                    <div className="relative group">
                        <Search className="absolute left-4 top-4 w-5 h-5 text-muted-foreground" />
                        <input 
                            type="text" 
                            placeholder="Neural search... (e.g., 'Moments of pure joy')"
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); if(!e.target.value) setSemanticResults(null); }}
                            onKeyDown={(e) => e.key === 'Enter' && handleNeuralSearch()}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl pl-12 pr-16 py-4 outline-none focus:ring-4 focus:ring-primary/5 transition-all font-medium text-lg"
                        />
                        <button 
                            onClick={handleNeuralSearch}
                            disabled={isNeuralSearching || !searchQuery}
                            className="absolute right-3 top-3 bottom-3 aspect-square rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                        >
                            {isNeuralSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <BrainCircuit className="w-5 h-5" />}
                        </button>
                    </div>
                )}
            </header>

            <div className="flex-1 overflow-y-auto pr-1 scrollbar-hide">
                {viewMode === 'map' && <JournalMaps />}
                {viewMode === 'capsules' && <MemoryCapsules />}
                {viewMode === 'list' && (
                    <div className="max-w-4xl mx-auto space-y-8 py-4">
                        {filteredEntries.length === 0 ? (
                            <div className="text-center py-24 bg-muted/20 rounded-[3rem] border-2 border-dashed border-border flex flex-col items-center">
                                <Sparkles className="w-12 h-12 text-muted-foreground/30 mb-4" />
                                <p className="text-xs font-black uppercase tracking-widest opacity-40">No matching fragments</p>
                            </div>
                        ) : (
                            filteredEntries.map((entry, i) => (
                                <div key={entry.id} className="bg-card p-10 rounded-[3rem] shadow-soft border border-border hover:shadow-card transition-all group relative animate-slide-up">
                                    <button onClick={() => handleDeleteEntry(entry.id)} className="absolute top-8 right-8 p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-4 h-4" /></button>
                                    <span className="text-[10px] font-black text-primary bg-primary/5 px-3 py-1.5 rounded-lg uppercase tracking-widest mb-6 inline-block">{entry.date}</span>
                                    <h3 className="font-bold text-3xl text-foreground mb-4 font-serif leading-tight">{entry.title}</h3>
                                    <p className="text-muted-foreground text-lg leading-loose whitespace-pre-wrap font-serif italic">{entry.content}</p>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
            {viewMode === 'list' && <button onClick={() => setShowAddModal(true)} className="fixed bottom-32 right-8 w-16 h-16 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center hover:scale-110 active:scale-90 transition-all z-30"><Plus /></button>}
        </div>
    );
};

export default LifeJournal;
