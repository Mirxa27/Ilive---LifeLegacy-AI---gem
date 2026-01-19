
import React, { useState, useEffect } from 'react';
import { Search, MapPin, Navigation, Trash, Map as MapIcon, Loader2, Globe, ExternalLink, Compass } from 'lucide-react';
import { findPlaces } from '../services/geminiService';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

declare var Toastify: any;

const JournalMaps: React.FC = () => {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState<{ text: string, urls: any[] } | null>(null);
    const [loading, setLoading] = useState(false);
    const [entries, setEntries] = useState<JournalEntry[]>([]);

    useEffect(() => {
        setEntries(StorageService.Journal.getAll().filter(e => e.groundingLinks && e.groundingLinks.length > 0));
    }, []);

    const handleSearch = async () => {
        if (!query) return;
        setLoading(true);
        try {
            let location;
            try {
                const pos: GeolocationPosition = await new Promise((resolve, reject) => 
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 })
                );
                location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            } catch (e) { }

            const data = await findPlaces(query, location);
            setResult(data);
        } catch (e: any) {
            console.error(e);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Location Services Unreachable", style: { background: "#ef4444" } }).showToast();
        } finally {
            setLoading(false);
        }
    };

    const saveEntry = () => {
        if (!result) return;
        const entry: JournalEntry = { 
            id: Date.now().toString(), 
            title: query, 
            content: result.text, 
            groundingLinks: result.urls, 
            date: new Date().toLocaleDateString(),
            timestamp: Date.now()
        };
        
        if (StorageService.Journal.add(entry)) {
            setEntries(StorageService.Journal.getAll().filter(e => e.groundingLinks && e.groundingLinks.length > 0));
            setQuery('');
            setResult(null);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Place Memory Mapped", style: { background: "#10b981" } }).showToast();
        }
    };

    const deleteEntry = (id: string) => {
        if (confirm("Remove this place memory?")) {
            StorageService.Journal.delete(id);
            setEntries(StorageService.Journal.getAll().filter(e => e.groundingLinks && e.groundingLinks.length > 0));
        }
    }

    const getMapLocation = () => {
        if (!result) return '';
        const place = result.urls.find(u => u.title && u.title !== 'Web Source')?.title || query;
        return place;
    }

    return (
        <div className="max-w-7xl mx-auto pb-20 px-4 animate-fade-in">
             <header className="mb-10 flex flex-col md:flex-row justify-between items-start gap-6 pt-6">
                <div>
                    <h2 className="text-4xl md:text-5xl font-black text-foreground font-serif flex items-center gap-4 tracking-tighter">
                         <div className="bg-emerald-100 dark:bg-emerald-900/30 p-3 rounded-[1.5rem] text-emerald-600 dark:text-emerald-400 shadow-lg shadow-emerald-500/20">
                             <MapIcon className="w-8 h-8" />
                        </div>
                        Life Map
                    </h2>
                    <p className="text-muted-foreground mt-3 text-lg font-medium">Anchor your memories to the physical world.</p>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Search & Preview Column */}
                <div className="lg:col-span-7 space-y-8">
                    <div className="bg-card p-8 rounded-[2.5rem] shadow-soft border border-border">
                        <label className="block text-xs font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">Locate Memory</label>
                        <div className="flex gap-3 relative">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-muted-foreground" />
                            <input 
                                type="text" 
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="e.g., The cafe where we met in Paris..."
                                className="flex-1 bg-muted/30 border border-border rounded-2xl pl-16 pr-6 py-5 focus:bg-background focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-muted-foreground text-foreground text-lg font-medium shadow-inner"
                            />
                            <button 
                                onClick={handleSearch}
                                disabled={loading || !query}
                                className="bg-primary hover:bg-primary/90 text-primary-foreground w-20 rounded-2xl font-bold transition-all shadow-xl flex items-center justify-center disabled:opacity-50 active:scale-95"
                            >
                                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <MapPin className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>

                    <AnimatePresence>
                        {result && (
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="bg-card p-2 rounded-[2.5rem] shadow-card border border-border overflow-hidden"
                            >
                                {/* Visual Map Embed */}
                                <div className="rounded-[2rem] overflow-hidden shadow-inner border border-border h-64 md:h-80 w-full relative bg-muted group">
                                    <iframe 
                                        width="100%" 
                                        height="100%" 
                                        style={{ border: 0 }} 
                                        loading="lazy" 
                                        allowFullScreen 
                                        src={`https://maps.google.com/maps?q=${encodeURIComponent(getMapLocation())}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                                        className="grayscale group-hover:grayscale-0 transition-all duration-700"
                                    ></iframe>
                                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest shadow-sm border border-black/5 text-slate-900 flex items-center gap-2">
                                        <Globe className="w-3 h-3" /> Satellite Link
                                    </div>
                                </div>

                                <div className="p-6 md:p-8">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h3 className="text-2xl font-black text-foreground font-serif">{query}</h3>
                                            <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mt-1">Location Verified</p>
                                        </div>
                                    </div>

                                    <div className="prose prose-slate dark:prose-invert max-w-none text-muted-foreground leading-relaxed bg-muted/30 p-6 rounded-3xl border border-border font-serif text-lg italic">
                                        <p>{result.text}</p>
                                    </div>
                                    
                                    {result.urls.length > 0 && (
                                        <div className="mt-8">
                                            <h4 className="text-[10px] font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">Coordinates & Sources</h4>
                                            <div className="flex flex-wrap gap-2">
                                                {result.urls.map((url, i) => (
                                                    <a 
                                                        key={i} 
                                                        href={url.uri} 
                                                        target="_blank" 
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors border border-emerald-100 dark:border-emerald-800 uppercase tracking-wide"
                                                    >
                                                        <ExternalLink className="w-3 h-3" />
                                                        {url.title}
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-8 pt-6 border-t border-border flex justify-end gap-3">
                                        <button 
                                            onClick={() => setResult(null)}
                                            className="px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-widest text-muted-foreground hover:bg-muted transition-colors"
                                        >
                                            Discard
                                        </button>
                                        <button 
                                            onClick={saveEntry}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-emerald-900/20 transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2"
                                        >
                                            <MapPin className="w-4 h-4" /> Pin Memory
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* List Column */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-muted/10 p-8 rounded-[3rem] border border-border h-full min-h-[600px] relative overflow-hidden">
                        
                        <h3 className="font-black text-foreground text-xl mb-8 flex items-center gap-3 relative z-10 px-2">
                            <MapPin className="w-6 h-6 text-emerald-600" />
                            Saved Landmarks
                        </h3>
                        
                        {entries.length === 0 ? (
                            <div className="text-center py-24 flex flex-col items-center opacity-50 relative z-10">
                                <div className="w-20 h-20 bg-muted/50 rounded-full flex items-center justify-center mb-6">
                                    <Compass className="w-10 h-10 text-muted-foreground" />
                                </div>
                                <p className="text-muted-foreground font-black uppercase tracking-widest text-xs">No coordinates mapped</p>
                                <p className="text-xs text-muted-foreground mt-2 max-w-[200px]">Search for a meaningful location to pin it here.</p>
                            </div>
                        ) : (
                            <div className="space-y-4 relative z-10">
                            {entries.map(entry => (
                                <motion.div 
                                    layout
                                    key={entry.id} 
                                    className="bg-card p-6 rounded-[2rem] shadow-sm border border-border group relative hover:border-emerald-500/30 hover:shadow-lg transition-all"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <span className="text-[9px] font-black uppercase tracking-widest text-primary bg-primary/5 px-3 py-1.5 rounded-lg border border-primary/10">{entry.date}</span>
                                        <button onClick={() => deleteEntry(entry.id)} className="text-muted-foreground hover:text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-full transition-all opacity-0 group-hover:opacity-100">
                                            <Trash className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <h4 className="font-bold text-foreground mb-3 font-serif text-xl leading-tight">{entry.title}</h4>
                                    <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-5 font-medium">{entry.content}</p>
                                    {entry.groundingLinks && entry.groundingLinks.length > 0 && (
                                        <div className="pt-4 border-t border-border">
                                            <a href={entry.groundingLinks[0].uri} target="_blank" className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 rounded-lg hover:bg-emerald-100 transition-colors">
                                                <Navigation className="w-3 h-3" />
                                                {entry.groundingLinks[0].title}
                                            </a>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JournalMaps;
