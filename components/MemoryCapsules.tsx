
import React, { useState, useEffect } from 'react';
import { Hourglass, Lock, Unlock, Plus, Calendar, Mail, Trash2, X, Sparkles, Clock, ShieldCheck, Box } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Capsule } from '../types';
import StorageService from '../services/storageService';

declare var Toastify: any;

const MemoryCapsules: React.FC = () => {
    const [capsules, setCapsules] = useState<Capsule[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [newCapsule, setNewCapsule] = useState<Partial<Capsule>>({
        title: '',
        message: '',
        recipients: '',
        unlockDate: ''
    });

    useEffect(() => {
        setCapsules(StorageService.Capsules.getAll());
    }, []);

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCapsule.title || !newCapsule.unlockDate || !newCapsule.message) return;

        const capsule: Capsule = {
            id: Date.now().toString(),
            title: newCapsule.title!,
            message: newCapsule.message!,
            unlockDate: newCapsule.unlockDate!,
            recipients: newCapsule.recipients || '',
            created: Date.now()
        };

        if (StorageService.Capsules.add(capsule)) {
             setCapsules(StorageService.Capsules.getAll());
             setNewCapsule({ title: '', message: '', recipients: '', unlockDate: '' });
             setShowForm(false);
             if (typeof Toastify !== 'undefined') Toastify({ text: "Capsule sealed in the vault.", style: { background: "#10b981" } }).showToast();
        }
    };

    const handleDelete = (id: string) => {
        if (confirm('Permanently remove this time capsule?')) {
            if (StorageService.Capsules.delete(id)) {
                setCapsules(StorageService.Capsules.getAll());
            }
        }
    };

    const isUnlocked = (dateStr: string) => new Date(dateStr) <= new Date();

    return (
        <div className="max-w-6xl mx-auto pb-12 animate-fade-in px-4">
            <header className="mb-12 flex flex-col md:flex-row justify-between md:items-end gap-6">
                <div>
                    <h2 className="text-5xl font-black text-foreground font-serif tracking-tighter flex items-center gap-4">
                        <div className="bg-gradient-to-br from-amber-400 to-amber-600 p-3 rounded-[1.5rem] text-slate-900 shadow-lg shadow-amber-500/20">
                             <Hourglass className="w-8 h-8" />
                        </div>
                        Time Vault
                    </h2>
                    <p className="text-muted-foreground mt-3 text-xl font-light">Send messages across the temporal horizon.</p>
                </div>
                {!showForm && (
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-foreground text-background px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 transition-all hover:scale-105 active:scale-95 shadow-xl"
                    >
                        <Plus className="w-4 h-4" />
                        Seal New Memory
                    </button>
                )}
            </header>

            <AnimatePresence>
                {showForm && (
                    <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mb-12"
                    >
                        <div className="bg-card border border-border rounded-[3rem] p-10 shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-[100px] pointer-events-none translate-x-1/2 -translate-y-1/2"></div>
                            
                            <div className="flex justify-between items-center mb-8 relative z-10">
                                <h3 className="text-2xl font-black text-foreground font-serif">Construct Capsule</h3>
                                <button onClick={() => setShowForm(false)} className="p-3 hover:bg-muted rounded-full transition-colors text-muted-foreground hover:text-foreground">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <form onSubmit={handleCreate} className="space-y-8 relative z-10">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-muted-foreground uppercase tracking-widest ml-1">Label</label>
                                        <input
                                            type="text"
                                            required
                                            value={newCapsule.title}
                                            onChange={e => setNewCapsule({ ...newCapsule, title: e.target.value })}
                                            className="w-full bg-muted/30 border-2 border-transparent focus:border-amber-500/50 rounded-2xl px-6 py-4 text-lg outline-none transition-all placeholder:text-muted-foreground/50 font-medium"
                                            placeholder="e.g. For my daughter's wedding"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-muted-foreground uppercase tracking-widest ml-1">Unlock Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={newCapsule.unlockDate}
                                            onChange={e => setNewCapsule({ ...newCapsule, unlockDate: e.target.value })}
                                            className="w-full bg-muted/30 border-2 border-transparent focus:border-amber-500/50 rounded-2xl px-6 py-4 text-lg outline-none transition-all font-medium"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <label className="text-xs font-black text-muted-foreground uppercase tracking-widest ml-1">Payload</label>
                                    <textarea
                                        required
                                        value={newCapsule.message}
                                        onChange={e => setNewCapsule({ ...newCapsule, message: e.target.value })}
                                        className="w-full h-48 bg-muted/30 border-2 border-transparent focus:border-amber-500/50 rounded-3xl px-6 py-6 text-xl font-serif outline-none transition-all placeholder:text-muted-foreground/50 resize-none leading-relaxed italic"
                                        placeholder="Write something that will matter in 10 years..."
                                    />
                                </div>
                                <div className="flex justify-end pt-4">
                                    <button
                                        type="submit"
                                        className="bg-amber-600 hover:bg-amber-500 text-white px-12 py-5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-amber-900/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-3"
                                    >
                                        <ShieldCheck className="w-5 h-5" /> Encrypt & Seal
                                    </button>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {capsules.length === 0 && !showForm && (
                    <div className="col-span-full py-32 flex flex-col items-center justify-center opacity-60">
                        <Box className="w-24 h-24 text-muted-foreground mb-6 stroke-1" />
                        <h3 className="text-3xl font-serif font-bold text-foreground mb-2">Vault Empty</h3>
                        <p className="text-muted-foreground text-lg">No time capsules sealed.</p>
                    </div>
                )}

                {capsules.map((capsule, i) => {
                    const unlocked = isUnlocked(capsule.unlockDate);
                    return (
                        <motion.div 
                            key={capsule.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className={`group relative overflow-hidden rounded-[2.5rem] p-1 border transition-all duration-500 hover:shadow-2xl h-[450px] flex flex-col ${
                                unlocked 
                                ? 'bg-gradient-to-b from-amber-200/20 to-amber-500/5 border-amber-500/30' 
                                : 'bg-gradient-to-b from-slate-800 to-slate-950 border-white/10'
                            }`}
                        >
                            {/* Glass Layer */}
                            <div className="absolute inset-0 bg-white/[0.02] backdrop-blur-sm pointer-events-none"></div>
                            
                            <div className="relative z-10 flex flex-col h-full p-7">
                                <div className="flex justify-between items-start mb-8">
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg backdrop-blur-md border ${
                                        unlocked 
                                        ? 'bg-amber-500 text-white border-amber-400' 
                                        : 'bg-white/5 text-slate-400 border-white/10'
                                    }`}>
                                        {unlocked ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                                    </div>
                                    <button
                                        onClick={() => handleDelete(capsule.id)}
                                        className="text-muted-foreground hover:text-red-500 p-3 hover:bg-white/10 rounded-full transition-all opacity-0 group-hover:opacity-100"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="mb-auto">
                                    <h3 className={`font-bold text-2xl font-serif mb-4 leading-tight ${unlocked ? 'text-amber-100' : 'text-slate-300'}`}>
                                        {capsule.title}
                                    </h3>
                                    <div className="flex flex-col gap-2">
                                        <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${unlocked ? 'text-amber-300' : 'text-slate-500'}`}>
                                            {unlocked ? <Sparkles className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                                            <span>{unlocked ? 'Thawed' : `Opens ${new Date(capsule.unlockDate).toLocaleDateString()}`}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className={`mt-8 relative rounded-3xl p-6 flex-1 overflow-y-auto border backdrop-blur-md transition-all ${
                                    unlocked 
                                    ? 'bg-amber-950/40 border-amber-500/30 shadow-inner' 
                                    : 'bg-black/40 border-white/5 flex items-center justify-center'
                                }`}>
                                    {unlocked ? (
                                        <p className="text-base font-serif italic text-amber-50 leading-loose whitespace-pre-wrap">{capsule.message}</p>
                                    ) : (
                                        <div className="text-center opacity-40">
                                            <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-2"></div>
                                            <div className="w-8 h-1 bg-white/20 rounded-full mx-auto"></div>
                                            <p className="mt-4 text-[10px] font-black uppercase tracking-widest">Content Sealed</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
};

export default MemoryCapsules;
