
import React, { useState } from 'react';
import { Map, List, Calendar as CalendarIcon, MapPin, Play, ImageIcon, Video, Film, Plus, X, BookPlus, Sparkles, Search, Trash2, Volume2 } from 'lucide-react';
import JournalMaps from './JournalMaps';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import MemoryCapsules from './MemoryCapsules';

declare var Toastify: any;

const LifeJournal: React.FC = () => {
    const [viewMode, setViewMode] = useState<'list' | 'map' | 'capsules'>('list');
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [entries, setEntries] = useState<JournalEntry[]>(StorageService.Journal.getAll());

    const refreshEntries = () => {
        setEntries(StorageService.Journal.getAll());
    };

    const handleSaveManualEntry = () => {
        if (!newTitle || !newContent) return;
        const entry: JournalEntry = {
            id: Date.now().toString(),
            title: newTitle,
            content: newContent,
            date: new Date().toLocaleDateString(),
            timestamp: Date.now()
        };
        StorageService.Journal.add(entry);
        setNewTitle('');
        setNewContent('');
        setShowAddModal(false);
        refreshEntries();
        if (typeof Toastify !== 'undefined') Toastify({ text: "Memory Archived", style: { background: "#10b981" } }).showToast();
    };

    const handleDeleteEntry = (id: string) => {
        if(confirm("Are you sure you want to erase this memory?")) {
            StorageService.Journal.delete(id);
            refreshEntries();
            if (typeof Toastify !== 'undefined') Toastify({ text: "Memory Deleted", style: { background: "#ef4444" } }).showToast();
        }
    };

    const filteredEntries = entries.filter(e => 
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        e.content.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="max-w-5xl mx-auto pb-12 h-full flex flex-col relative">
             {/* Manual Entry Modal */}
             {showAddModal && (
                <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 border border-border rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-slide-up">
                        <div className="p-6 border-b border-border flex justify-between items-center bg-muted/30">
                            <h3 className="font-bold text-xl font-serif">Capture a Memory</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div>
                                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">Heading</label>
                                <input 
                                    type="text" 
                                    value={newTitle} 
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    placeholder="The Summer of '98..."
                                    className="w-full bg-muted/50 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">Your Story</label>
                                <textarea 
                                    value={newContent} 
                                    onChange={(e) => setNewContent(e.target.value)}
                                    placeholder="Write your heart out..."
                                    className="w-full h-48 bg-muted/50 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 resize-none font-serif text-lg"
                                />
                            </div>
                            <button 
                                onClick={handleSaveManualEntry}
                                disabled={!newTitle || !newContent}
                                className="w-full bg-primary text-primary-foreground py-4 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <BookPlus className="w-5 h-5" />
                                Archive to Timeline
                            </button>
                        </div>
                    </div>
                </div>
             )}

             <header className="mb-6 pb-4 flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white font-serif">Life Journal</h2>
                        <p className="text-slate-500 mt-1 text-sm">Chronicle your journey through time and space.</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                            <button 
                                onClick={() => setViewMode('list')}
                                className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                <List className="w-4 h-4" /> Timeline
                            </button>
                            <button 
                                onClick={() => setViewMode('map')}
                                className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'map' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                <Map className="w-4 h-4" /> Places
                            </button>
                            <button 
                                onClick={() => setViewMode('capsules')}
                                className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'capsules' ? 'bg-white dark:bg-slate-700 shadow text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                <CalendarIcon className="w-4 h-4" /> Capsules
                            </button>
                        </div>
                        {viewMode === 'list' && (
                            <button 
                                onClick={() => setShowAddModal(true)}
                                className="p-2.5 bg-primary text-primary-foreground rounded-xl shadow-md hover:scale-105 transition-transform active:scale-95"
                            >
                                <Plus className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </div>

                {viewMode === 'list' && entries.length > 0 && (
                    <div className="relative">
                        <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                        <input 
                            type="text" 
                            placeholder="Search your memories..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                        />
                    </div>
                )}
            </header>

            <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide">
                {viewMode === 'map' && <JournalMaps />}
                {viewMode === 'capsules' && <MemoryCapsules />}
                {viewMode === 'list' && (
                    <div className="max-w-3xl mx-auto space-y-8 py-4">
                        {entries.length === 0 ? (
                            <div className="text-center py-20 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700">
                                <Sparkles className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                <h3 className="text-lg font-bold text-slate-600 dark:text-slate-400">Your legacy is waiting to be written</h3>
                                <p className="text-slate-400 text-sm mb-8 px-8">Every long journey begins with a single entry. What's on your mind today?</p>
                                <button 
                                    onClick={() => setShowAddModal(true)} 
                                    className="bg-primary text-primary-foreground px-8 py-3 rounded-full font-bold shadow-lg hover:-translate-y-1 transition-all"
                                >
                                    Write First Memory
                                </button>
                            </div>
                        ) : (
                            filteredEntries.map((entry, i) => (
                                <div key={entry.id} className="relative pl-8 md:pl-0 animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
                                    <div className="hidden md:block absolute left-[50%] top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-800 -translate-x-1/2"></div>
                                    <div className={`md:flex items-start justify-between gap-8 ${i % 2 === 0 ? 'md:flex-row-reverse' : ''}`}>
                                        <div className="absolute left-0 md:left-[50%] w-4 h-4 rounded-full bg-white dark:bg-slate-900 border-4 border-primary shadow-sm z-10 md:-translate-x-1/2 mt-6 md:mt-6"></div>
                                        <div className="w-full md:w-[45%] bg-card p-6 rounded-3xl shadow-soft border border-border hover:shadow-card transition-all group relative">
                                            <button 
                                                onClick={() => handleDeleteEntry(entry.id)} 
                                                className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                            
                                            <div className="flex items-center justify-between mb-4">
                                                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-md uppercase tracking-wider">
                                                    {entry.date}
                                                </span>
                                                <div className="flex gap-2 opacity-50 group-hover:opacity-100 transition-opacity mr-8">
                                                    {entry.media && entry.media.type === 'image' && <ImageIcon className="w-4 h-4 text-amber-500" />}
                                                    {entry.media && entry.media.type === 'video' && <Video className="w-4 h-4 text-blue-500" />}
                                                    {entry.media && entry.media.type === 'audio' && <Volume2 className="w-4 h-4 text-purple-500" />}
                                                    {entry.groundingLinks && entry.groundingLinks.length > 0 && (
                                                        <MapPin className="w-4 h-4 text-emerald-500" />
                                                    )}
                                                </div>
                                            </div>
                                            {entry.media && (
                                                <div className="mb-4 rounded-2xl overflow-hidden border border-border shadow-inner bg-muted">
                                                    {entry.media.type === 'image' ? (
                                                        <img src={entry.media.source} alt={entry.title} className="w-full h-auto object-cover max-h-60" />
                                                    ) : entry.media.type === 'video' ? (
                                                        <video src={entry.media.source} className="w-full h-full object-cover" controls />
                                                    ) : entry.media.type === 'audio' ? (
                                                        <div className="p-4 bg-slate-50 flex items-center justify-center">
                                                            <audio src={entry.media.source} controls className="w-full" />
                                                        </div>
                                                    ) : null}
                                                </div>
                                            )}
                                            <h3 className="font-bold text-xl text-foreground mb-3 font-serif leading-tight">{entry.title}</h3>
                                            <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap font-sans italic">{entry.content}</p>
                                        </div>
                                        <div className="hidden md:block w-[45%]"></div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default LifeJournal;
