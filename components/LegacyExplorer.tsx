
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ZoomIn, ZoomOut, Database, Calendar, Play, Image as ImageIcon, X, Search, Move } from 'lucide-react';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';

const LegacyExplorer: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
    const [zoom, setZoom] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
    const [showHint, setShowHint] = useState(true);
    
    // Virtual dimensions for the universe
    const UNIVERSE_WIDTH = 2000;
    const UNIVERSE_HEIGHT = 1500;

    useEffect(() => {
        // Load and sort chronologically for the "constellation line"
        const loaded = StorageService.Journal.getAll().sort((a, b) => 
            new Date(a.date).getTime() - new Date(b.date).getTime()
        );
        setEntries(loaded);
        setTimeout(() => setShowHint(false), 4000);
    }, []);

    const stars = useMemo(() => {
        return entries.map((entry, idx) => {
            // Deterministic random position based on ID content
            const seed = entry.id.split('').reduce((a,c) => a + c.charCodeAt(0), 0);
            const x = (seed * 9301 + 49297) % UNIVERSE_WIDTH; 
            const y = (seed * 49297 + 9301) % UNIVERSE_HEIGHT;
            
            const isMatch = !searchQuery || 
                entry.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                entry.content.toLowerCase().includes(searchQuery.toLowerCase());

            return {
                ...entry,
                x,
                y,
                size: 4 + Math.min(entry.content.length / 100, 10), // Bigger stars for longer entries
                color: idx % 3 === 0 ? '#B4941F' : idx % 3 === 1 ? '#0ea5e9' : '#ffffff', // Gold, Blue, White
                isMatch
            };
        });
    }, [entries, searchQuery]);

    const visibleStars = stars.filter(s => s.isMatch);

    return (
        <div className="fixed inset-0 z-50 bg-[#020617] text-white flex flex-col overflow-hidden">
            
            {/* --- SPACE BACKGROUND --- */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(30,27,75,0.3)_0%,#020617_100%)]"></div>
                <div className="absolute inset-0 opacity-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay"></div>
                {/* Distant stars */}
                {[...Array(100)].map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute rounded-full bg-white"
                        initial={{ opacity: Math.random() * 0.5 }}
                        animate={{ opacity: [0.1, 0.5, 0.1] }}
                        transition={{ duration: Math.random() * 3 + 2, repeat: Infinity }}
                        style={{
                            width: Math.random() * 2 + 'px',
                            height: Math.random() * 2 + 'px',
                            top: Math.random() * 100 + '%',
                            left: Math.random() * 100 + '%',
                        }}
                    />
                ))}
            </div>

            {/* --- HUD --- */}
            <header className="relative z-30 px-6 py-6 flex flex-col md:flex-row justify-between items-center bg-gradient-to-b from-black/80 via-black/40 to-transparent gap-4 pointer-events-none">
                <div className="flex items-center gap-6 pointer-events-auto w-full md:w-auto">
                    <button 
                        onClick={onBack}
                        className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all backdrop-blur-md"
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <h2 className="text-2xl md:text-3xl font-black font-serif tracking-tight">Neural Constellation</h2>
                        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-legacy-gold mt-1 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-legacy-gold animate-pulse"></span>
                            {visibleStars.length} Memories Active
                        </p>
                    </div>
                </div>
                
                <div className="flex items-center gap-4 pointer-events-auto w-full md:w-auto">
                    <div className="relative group flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                            type="text" 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Locate coordinates..."
                            className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:ring-1 focus:ring-legacy-gold/50 outline-none backdrop-blur-md transition-all"
                        />
                    </div>
                    <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md shrink-0">
                        <button onClick={() => setZoom(prev => Math.min(2, prev + 0.2))} className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors"><ZoomIn className="w-5 h-5" /></button>
                        <button onClick={() => setZoom(prev => Math.max(0.5, prev - 0.2))} className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors"><ZoomOut className="w-5 h-5" /></button>
                    </div>
                </div>
            </header>

            {/* --- INTERACTIVE UNIVERSE --- */}
            <div className="flex-1 overflow-auto relative cursor-grab active:cursor-grabbing scrollbar-hide">
                <motion.div 
                    className="relative origin-center transition-transform duration-500 ease-out"
                    style={{ 
                        width: UNIVERSE_WIDTH, 
                        height: UNIVERSE_HEIGHT,
                        scale: zoom 
                    }}
                >
                    {/* Constellation Lines (Only between visible stars) */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20">
                        <defs>
                            <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="transparent" />
                                <stop offset="50%" stopColor="#B4941F" />
                                <stop offset="100%" stopColor="transparent" />
                            </linearGradient>
                        </defs>
                        <motion.path
                            d={`M ${visibleStars.map(s => `${s.x} ${s.y}`).join(' L ')}`}
                            stroke="url(#line-gradient)"
                            strokeWidth="2"
                            fill="none"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 3, ease: "easeInOut" }}
                        />
                    </svg>

                    {/* Star Nodes */}
                    {stars.map((star, i) => (
                        <motion.button
                            key={star.id}
                            className="absolute group focus:outline-none"
                            style={{ 
                                left: star.x, 
                                top: star.y,
                                transform: `translate(-50%, -50%)`
                            }}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ 
                                scale: star.isMatch ? 1 : 0.2, 
                                opacity: star.isMatch ? 1 : 0.2,
                                zIndex: star.isMatch ? 10 : 0
                            }}
                            onClick={() => star.isMatch && setSelectedEntry(star)}
                            whileHover={star.isMatch ? { scale: 1.5, zIndex: 50 } : {}}
                        >
                            <div className="relative flex items-center justify-center">
                                {/* Orbit Rings */}
                                <div className="absolute inset-0 rounded-full border border-white/20 opacity-0 group-hover:opacity-100 transition-all duration-500 scale-150 animate-spin-slow" style={{ width: star.size * 4, height: star.size * 4, left: -star.size * 1.5, top: -star.size * 1.5 }}></div>
                                
                                {/* Glow */}
                                <div 
                                    className="absolute inset-0 rounded-full blur-md transition-opacity duration-300 opacity-50 group-hover:opacity-100"
                                    style={{ backgroundColor: star.color, width: star.size * 2, height: star.size * 2, left: -star.size / 2, top: -star.size / 2 }}
                                ></div>
                                
                                {/* Core */}
                                <div 
                                    className="rounded-full shadow-lg relative z-10"
                                    style={{ width: star.size, height: star.size, backgroundColor: star.color === '#ffffff' ? '#fff' : star.color }}
                                ></div>

                                {/* Label Tooltip */}
                                <div className="absolute top-full mt-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap z-20">
                                    <div className="bg-slate-900/90 backdrop-blur-md border border-white/20 px-4 py-2 rounded-xl text-center shadow-2xl">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{star.date}</p>
                                        <p className="text-sm font-bold text-white max-w-[200px] truncate">{star.title}</p>
                                    </div>
                                </div>
                            </div>
                        </motion.button>
                    ))}
                </motion.div>
            </div>

            {/* --- DETAIL DRAWER --- */}
            <AnimatePresence>
                {selectedEntry && (
                    <motion.div 
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: "spring", damping: 30, stiffness: 300 }}
                        className="absolute top-0 right-0 bottom-0 w-full md:w-[500px] bg-slate-950/95 backdrop-blur-3xl border-l border-white/10 z-40 shadow-2xl flex flex-col"
                    >
                        <div className="p-8 border-b border-white/5 flex justify-between items-start bg-black/20">
                            <div>
                                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-legacy-gold/10 text-legacy-gold text-[10px] font-black uppercase tracking-widest border border-legacy-gold/20 mb-4">
                                    <Calendar className="w-3 h-3" /> {selectedEntry.date}
                                </span>
                                <h3 className="text-3xl font-black font-serif text-white leading-tight">{selectedEntry.title}</h3>
                            </div>
                            <button onClick={() => setSelectedEntry(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400 hover:text-white" /></button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide">
                            <div className="prose prose-invert prose-lg max-w-none">
                                <p className="font-serif leading-loose text-slate-300 whitespace-pre-wrap first-letter:text-5xl first-letter:font-bold first-letter:text-legacy-gold first-letter:mr-3 first-letter:float-left">
                                    {selectedEntry.content}
                                </p>
                            </div>

                            {selectedEntry.media && (
                                <div className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-black relative group">
                                    {selectedEntry.media.type === 'image' && (
                                        <>
                                            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Visual Record</div>
                                            <img src={selectedEntry.media.source} className="w-full h-auto object-cover" />
                                        </>
                                    )}
                                    {selectedEntry.media.type === 'video' && (
                                        <>
                                            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2"><Play className="w-4 h-4" /> Motion Record</div>
                                            <video src={selectedEntry.media.source} controls className="w-full" />
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                        
                        <div className="p-6 border-t border-white/5 bg-black/20 text-center">
                            <p className="text-xs text-slate-500 font-mono uppercase tracking-widest">Encrypted Block ID: {selectedEntry.id.substring(0, 12)}...</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* --- EMPTY STATE --- */}
            {entries.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6 animate-pulse">
                        <Database className="w-10 h-10 text-slate-600" />
                    </div>
                    <h3 className="text-2xl font-serif font-bold text-slate-500">Universe Uncharted</h3>
                    <p className="text-slate-600 text-sm mt-2 max-w-xs text-center">Begin journaling to populate your constellation.</p>
                </div>
            )}

            {/* --- MOBILE HINT --- */}
            <AnimatePresence>
                {showHint && entries.length > 0 && (
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 z-40 flex items-center gap-3 pointer-events-none"
                    >
                        <Move className="w-4 h-4 text-legacy-gold" />
                        <span className="text-xs font-bold uppercase tracking-widest text-white">Drag to Navigate</span>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LegacyExplorer;
