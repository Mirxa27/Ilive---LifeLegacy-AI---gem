
import React, { useState } from 'react';
import { Map, List, Calendar as CalendarIcon, MapPin, Play, ImageIcon, Video, Film } from 'lucide-react';
import JournalMaps from './JournalMaps';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import MemoryCapsules from './MemoryCapsules';

const LifeJournal: React.FC = () => {
    const [viewMode, setViewMode] = useState<'list' | 'map' | 'capsules'>('list');
    const entries = StorageService.Journal.getAll();

    return (
        <div className="max-w-5xl mx-auto pb-12 h-full flex flex-col">
             <header className="mb-6 border-b border-slate-200 pb-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 font-serif">Life Journal</h2>
                    <p className="text-slate-500 mt-1 text-sm">Chronicle your journey through time and space.</p>
                </div>
                
                <div className="flex bg-slate-100 p-1 rounded-xl">
                    <button 
                        onClick={() => setViewMode('list')}
                        className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'list' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                        <List className="w-4 h-4" /> Timeline
                    </button>
                    <button 
                        onClick={() => setViewMode('map')}
                        className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'map' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                        <Map className="w-4 h-4" /> Places
                    </button>
                    <button 
                        onClick={() => setViewMode('capsules')}
                        className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'capsules' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                        <CalendarIcon className="w-4 h-4" /> Capsules
                    </button>
                </div>
            </header>

            <div className="flex-1 overflow-hidden">
                {viewMode === 'map' && <JournalMaps />}
                {viewMode === 'capsules' && <MemoryCapsules />}
                {viewMode === 'list' && (
                    <div className="max-w-3xl mx-auto space-y-8 py-4">
                        {entries.length === 0 ? (
                            <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                                <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                <h3 className="text-lg font-bold text-slate-600">Your journal is empty</h3>
                                <p className="text-slate-400 text-sm mb-6">Switch to "Places" map to add your first memory location.</p>
                                <button onClick={() => setViewMode('map')} className="text-brand-600 font-bold hover:underline">
                                    Map a Memory
                                </button>
                            </div>
                        ) : (
                            entries.map((entry, i) => (
                                <div key={entry.id} className="relative pl-8 md:pl-0 animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
                                    {/* Timeline Line (Desktop) */}
                                    <div className="hidden md:block absolute left-[50%] top-0 bottom-0 w-px bg-slate-200 -translate-x-1/2"></div>
                                    
                                    <div className={`md:flex items-start justify-between gap-8 ${i % 2 === 0 ? 'md:flex-row-reverse' : ''}`}>
                                        {/* Date Node */}
                                        <div className="absolute left-0 md:left-[50%] w-4 h-4 rounded-full bg-white border-4 border-brand-200 shadow-sm z-10 md:-translate-x-1/2 mt-6 md:mt-6"></div>
                                        
                                        {/* Content Card */}
                                        <div className="w-full md:w-[45%] bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow group">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2 py-1 rounded-md uppercase tracking-wide">
                                                    {entry.date}
                                                </span>
                                                <div className="flex gap-2">
                                                    {entry.media && entry.media.type === 'image' && <ImageIcon className="w-4 h-4 text-amber-500" />}
                                                    {entry.media && entry.media.type === 'video' && <Video className="w-4 h-4 text-blue-500" />}
                                                    {entry.groundingLinks && entry.groundingLinks.length > 0 && (
                                                        <MapPin className="w-4 h-4 text-emerald-500" />
                                                    )}
                                                </div>
                                            </div>
                                            
                                            {/* Media Rendering */}
                                            {entry.media && (
                                                <div className="mb-4 rounded-xl overflow-hidden border border-slate-100 shadow-sm">
                                                    {entry.media.type === 'image' ? (
                                                        <img src={entry.media.source} alt={entry.title} className="w-full h-auto object-cover max-h-60" />
                                                    ) : entry.media.type === 'video' ? (
                                                        <div className="relative bg-black aspect-video flex items-center justify-center group/video">
                                                            <video src={entry.media.source} className="w-full h-full object-cover" controls />
                                                        </div>
                                                    ) : null}
                                                </div>
                                            )}

                                            <h3 className="font-bold text-lg text-slate-800 mb-2 font-serif">{entry.title}</h3>
                                            <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap">{entry.content}</p>
                                        </div>
                                        
                                        {/* Spacer for alternating layout */}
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
