
import React, { useState, useEffect } from 'react';
import { Map, Search, MapPin, Navigation, Trash, Map as MapIcon, Loader2 } from 'lucide-react';
import { findPlaces } from '../services/geminiService';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';

declare var Toastify: any;

const JournalMaps: React.FC = () => {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState<{ text: string, urls: any[] } | null>(null);
    const [loading, setLoading] = useState(false);
    const [entries, setEntries] = useState<JournalEntry[]>([]);

    useEffect(() => {
        setEntries(StorageService.Journal.getAll());
    }, []);

    const handleSearch = async () => {
        if (!query) return;
        setLoading(true);
        try {
            // Get user location for context
            let location;
            try {
                const pos: GeolocationPosition = await new Promise((resolve, reject) => 
                    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
                );
                location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            } catch (e) {
                // Non-blocking error for location
                if (typeof Toastify !== 'undefined') Toastify({ text: "Using global search (Location unavailable)", style: { background: "#f59e0b" } }).showToast();
            }

            const data = await findPlaces(query, location);
            setResult(data);
        } catch (e: any) {
            console.error(e);
            if (typeof Toastify !== 'undefined') Toastify({ text: e.message || "Search failed", style: { background: "#ef4444" } }).showToast();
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
            date: new Date().toLocaleDateString() 
        };
        
        if (StorageService.Journal.add(entry)) {
            setEntries(StorageService.Journal.getAll());
            setQuery('');
            setResult(null);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Memory mapped successfully", style: { background: "#10b981" } }).showToast();
        }
    };

    const deleteEntry = (id: string) => {
        if (confirm("Remove this entry?")) {
            if (StorageService.Journal.delete(id)) {
                setEntries(StorageService.Journal.getAll());
            }
        }
    }

    const getMapLocation = () => {
        if (!result) return '';
        const place = result.urls.find(u => u.title && u.title !== 'Web Source')?.title || query;
        return place;
    }

    return (
        <div className="max-w-6xl mx-auto pb-12">
             <header className="mb-10 flex flex-col md:flex-row justify-between items-start gap-6">
                <div>
                    <h2 className="text-4xl font-bold text-slate-900 font-serif flex items-center gap-3">
                         <div className="bg-emerald-100 p-2 rounded-xl text-emerald-600">
                             <MapIcon className="w-8 h-8" />
                        </div>
                        Life Map
                    </h2>
                    <p className="text-slate-500 mt-2 text-lg font-light">Pin your memories to the places where they happened.</p>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Search Column */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white p-6 rounded-3xl shadow-card border border-slate-100">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest">Find a location</label>
                        <div className="flex gap-3">
                            <input 
                                type="text" 
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="e.g., The best pizza place in Brooklyn near the bridge..."
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400"
                            />
                            <button 
                                onClick={handleSearch}
                                disabled={loading || !query}
                                className="bg-slate-900 hover:bg-slate-800 text-white px-6 rounded-xl font-bold transition-all shadow-lg shadow-slate-900/20 disabled:opacity-50 hover:-translate-y-0.5 active:scale-95"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {result && (
                        <div className="bg-white p-8 rounded-3xl shadow-card border border-slate-100 animate-slide-up space-y-6">
                            {/* Visual Map Embed */}
                            <div className="rounded-2xl overflow-hidden shadow-inner border border-slate-200 h-80 w-full relative bg-slate-100">
                                <iframe 
                                    width="100%" 
                                    height="100%" 
                                    style={{ border: 0 }} 
                                    loading="lazy" 
                                    allowFullScreen 
                                    src={`https://maps.google.com/maps?q=${encodeURIComponent(getMapLocation())}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                                ></iframe>
                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm border border-slate-200 text-slate-600">
                                    Google Maps
                                </div>
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-slate-900 mb-4 font-serif">Place Memory</h3>
                                <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                    <p>{result.text}</p>
                                </div>
                                
                                {result.urls.length > 0 && (
                                    <div className="mt-6">
                                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 tracking-widest">Identified Locations</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {result.urls.map((url, i) => (
                                                <a 
                                                    key={i} 
                                                    href={url.uri} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-colors border border-emerald-100"
                                                >
                                                    <MapPin className="w-3.5 h-3.5" />
                                                    {url.title}
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end gap-3">
                                    <button 
                                        onClick={() => setResult(null)}
                                        className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-colors"
                                    >
                                        Discard
                                    </button>
                                    <button 
                                        onClick={saveEntry}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-emerald-200 transition-all hover:-translate-y-0.5 active:scale-95"
                                    >
                                        Save Memory
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* List Column */}
                <div className="space-y-6">
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 h-full">
                        <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-emerald-600" />
                            Saved Places
                        </h3>
                        {entries.length === 0 ? (
                            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
                                <Map className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                                <p className="text-slate-400 text-sm font-medium">No places saved yet.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                            {entries.map(entry => (
                                <div key={entry.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 group relative hover:border-emerald-200 hover:shadow-md transition-all">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-1 rounded-md">{entry.date}</span>
                                        <button onClick={() => deleteEntry(entry.id)} className="text-slate-300 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                                            <Trash className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <h4 className="font-bold text-slate-800 mb-2 line-clamp-1 font-serif text-lg">{entry.title}</h4>
                                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">{entry.content}</p>
                                    {entry.groundingLinks && entry.groundingLinks.length > 0 && (
                                        <div className="pt-3 border-t border-slate-50">
                                            <a href={entry.groundingLinks[0].uri} target="_blank" className="text-xs text-emerald-600 flex items-center gap-1.5 hover:underline font-bold">
                                                <Navigation className="w-3 h-3" />
                                                {entry.groundingLinks[0].title}
                                            </a>
                                        </div>
                                    )}
                                </div>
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
