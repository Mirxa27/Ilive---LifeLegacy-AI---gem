
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Sparkles, ArrowLeft, Search, ZoomIn, ZoomOut, Database, Calendar } from 'lucide-react';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import { cn } from '../utils';

const LegacyExplorer: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
    const [zoom, setZoom] = useState(1);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setEntries(StorageService.Journal.getAll());
    }, []);

    const constellation = useMemo(() => {
        return entries.map((entry, idx) => {
            // Pseudo-random but deterministic placement based on ID
            const hash = entry.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            return {
                ...entry,
                x: (hash % 1000) / 10, // 0-100%
                y: ((hash * 13) % 1000) / 10, // 0-100%
                size: 2 + (entry.content.length / 500) * 3, // Size based on depth
                brightness: 0.4 + Math.random() * 0.6
            };
        });
    }, [entries]);

    return (
        <div className="fixed inset-0 z-50 bg-[#020617] text-white flex flex-col overflow-hidden">
            {/* Background Atmosphere */}
            <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(180,148,31,0.05)_0%,transparent_70%)]"></div>
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03]"></div>
            </div>

            {/* Navigation Header */}
            <header className="relative z-20 px-8 py-8 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center gap-6">
                    <button 
                        onClick={onBack}
                        className="p-3 rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all backdrop-blur-md"
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <h2 className="text-2xl font-black font-serif tracking-tight">Constellation of Memories</h2>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-legacy-gold mt-1">Linguistic Neural Mapping Active</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 backdrop-blur-md">
                        <button onClick={() => setZoom(prev => Math.min(2, prev + 0.2))} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"><ZoomIn className="w-4 h-4" /></button>
                        <button onClick={() => setZoom(prev => Math.max(0.5, prev - 0.2))} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"><ZoomOut className="w-4 h-4" /></button>
                    </div>
                </div>
            </header>

            {/* Interactive Starfield */}
            <main ref={containerRef} className="flex-1 relative cursor-grab active:cursor-grabbing overflow-hidden">
                <motion.div 
                    animate={{ scale: zoom }}
                    className="absolute inset-0 w-full h-full"
                >
                    {constellation.map((star, i) => (
                        <motion.button
                            key={star.id}
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ 
                                opacity: star.brightness, 
                                scale: 1,
                                y: [null, Math.random() * 10 - 5],
                            }}
                            transition={{ 
                                delay: i * 0.05, 
                                y: { duration: 4 + Math.random() * 4, repeat: Infinity, ease: "easeInOut" }
                            }}
                            onClick={() => setSelectedEntry(star)}
                            className="absolute group"
                            style={{ 
                                left: `${star.x}%`, 
                                top: `${star.y}%`,
                            }}
                        >
                            {/* Star Glow */}
                            <div className="absolute inset-0 rounded-full bg-legacy-gold blur-md opacity-0 group-hover:opacity-100 transition-opacity" style={{ transform: 'scale(3)' }}></div>
                            
                            {/* Star Body */}
                            <div 
                                className={cn(
                                    "rounded-full shadow-[0_0_10px_rgba(180,148,31,0.5)] transition-all",
                                    selectedEntry?.id === star.id ? "bg-white scale-150 shadow-[0_0_20px_#fff]" : "bg-legacy-gold group-hover:bg-white"
                                )}
                                style={{ width: star.size, height: star.size }}
                            ></div>

                            {/* Label (Visible on Hover) */}
                            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap">
                                <span className="bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full text-white">
                                    {star.title}
                                </span>
                            </div>
                        </motion.button>
                    ))}
                </motion.div>

                {/* Ambient Particles */}
                <div className="absolute inset-0 pointer-events-none">
                    {[...Array(50)].map((_, i) => (
                        <motion.div
                            key={i}
                            initial={{ 
                                x: Math.random() * 100 + "%", 
                                y: Math.random() * 100 + "%", 
                                opacity: Math.random() * 0.3 
                            }}
                            animate={{ 
                                opacity: [0, 0.4, 0],
                                scale: [0.5, 1, 0.5]
                            }}
                            transition={{ 
                                duration: 10 + Math.random() * 10, 
                                repeat: Infinity 
                            }}
                            className="absolute w-px h-px bg-white rounded-full"
                        />
                    ))}
                </div>
            </main>

            {/* Entry Detail Drawer */}
            <AnimatePresence>
                {selectedEntry && (
                    <motion.div 
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="absolute bottom-0 left-0 right-0 z-40 bg-slate-900/90 backdrop-blur-2xl border-t border-white/10 p-10 max-h-[60vh] overflow-y-auto"
                    >
                        <div className="max-w-3xl mx-auto relative">
                            <button 
                                onClick={() => setSelectedEntry(null)}
                                className="absolute -top-4 -right-4 p-3 bg-white/5 hover:bg-white/10 rounded-full transition-all"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-12 h-12 rounded-2xl bg-legacy-gold/20 flex items-center justify-center text-legacy-gold">
                                    <Sparkles className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-3xl font-black font-serif text-white tracking-tight">{selectedEntry.title}</h3>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 flex items-center gap-2">
                                            <Calendar className="w-3 h-3" /> {selectedEntry.date}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="prose prose-invert max-w-none">
                                <p className="text-xl font-serif italic leading-loose text-slate-300 whitespace-pre-wrap">
                                    "{selectedEntry.content}"
                                </p>
                            </div>

                            {selectedEntry.media && (
                                <div className="mt-10 rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl">
                                    {selectedEntry.media.type === 'image' && <img src={selectedEntry.media.source} className="w-full h-auto" />}
                                    {selectedEntry.media.type === 'video' && <video src={selectedEntry.media.source} controls className="w-full" />}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Empty State Overlay */}
            {entries.length === 0 && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center text-center p-8 bg-black/60 backdrop-blur-sm">
                    <Database className="w-20 h-20 text-slate-700 mb-6 stroke-1" />
                    <h3 className="text-3xl font-serif font-bold text-white mb-2">Universe Uncharted</h3>
                    <p className="text-slate-400 max-w-xs leading-relaxed">Your neural constellation is currently dark. Begin journaling to populate your legacy universe.</p>
                </div>
            )}
        </div>
    );
};

const X = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

export default LegacyExplorer;
