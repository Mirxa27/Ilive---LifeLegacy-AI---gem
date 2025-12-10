import React, { useState, useEffect } from 'react';
import { Hourglass, Lock, Unlock, Plus, Calendar, Mail, Trash2, X } from 'lucide-react';
import { Capsule } from '../types';
import StorageService from '../services/storageService';

// Helper for Toast calls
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
             if (typeof Toastify !== 'undefined') {
                Toastify({ text: "Capsule sealed successfully", style: { background: "#10b981" } }).showToast();
             }
        }
    };

    const handleDelete = (id: string) => {
        if (confirm('Are you sure you want to delete this capsule? This cannot be undone.')) {
            if (StorageService.Capsules.delete(id)) {
                setCapsules(StorageService.Capsules.getAll());
                if (typeof Toastify !== 'undefined') {
                    Toastify({ text: "Capsule deleted", style: { background: "#ef4444" } }).showToast();
                }
            }
        }
    };

    const isUnlocked = (dateStr: string) => {
        return new Date(dateStr) <= new Date();
    };

    const inputClass = "w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl px-4 py-3 focus:bg-white focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 outline-none transition-all duration-200 placeholder:text-slate-400";
    const labelClass = "block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2";

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <header className="mb-10 border-b border-slate-200 pb-6 flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3 font-serif">
                        <div className="bg-amber-100 p-2 rounded-xl text-amber-600">
                             <Hourglass className="w-6 h-6" />
                        </div>
                        Memory Capsules
                    </h2>
                    <p className="text-slate-500 mt-2 text-lg">Send messages to the future. Time-locked until the moment is right.</p>
                </div>
                {!showForm && (
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg hover:-translate-y-0.5 active:scale-95"
                    >
                        <Plus className="w-5 h-5" />
                        New Capsule
                    </button>
                )}
            </header>

            {showForm && (
                <div className="mb-10 bg-white p-8 rounded-3xl shadow-card border border-brand-100 animate-slide-up relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-brand-50 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl pointer-events-none"></div>
                    
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold text-slate-900 font-serif">Seal a New Memory</h3>
                        <button onClick={() => setShowForm(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <form onSubmit={handleCreate} className="space-y-6 relative z-10">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={labelClass}>Title</label>
                                <input
                                    type="text"
                                    required
                                    value={newCapsule.title}
                                    onChange={e => setNewCapsule({ ...newCapsule, title: e.target.value })}
                                    className={inputClass}
                                    placeholder="e.g. Open on your 18th Birthday"
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Unlock Date</label>
                                <input
                                    type="date"
                                    required
                                    value={newCapsule.unlockDate}
                                    onChange={e => setNewCapsule({ ...newCapsule, unlockDate: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Recipients (Optional)</label>
                            <input
                                type="text"
                                value={newCapsule.recipients}
                                onChange={e => setNewCapsule({ ...newCapsule, recipients: e.target.value })}
                                className={inputClass}
                                placeholder="Email or Name of the recipient"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Your Message</label>
                            <textarea
                                required
                                value={newCapsule.message}
                                onChange={e => setNewCapsule({ ...newCapsule, message: e.target.value })}
                                className={`${inputClass} h-40 resize-none font-serif text-lg leading-relaxed`}
                                placeholder="What wisdom do you want to share with the future?"
                            />
                        </div>
                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-50">
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="bg-brand-600 hover:bg-brand-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-brand-200 transition-all hover:-translate-y-0.5 active:scale-95"
                            >
                                Seal Capsule
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {capsules.length === 0 && !showForm && (
                    <div className="col-span-full text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 shadow-sm">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Hourglass className="w-10 h-10 text-slate-300" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">The Vault is Empty</h3>
                        <p className="text-slate-500 max-w-md mx-auto mb-8">Create your first time-locked message to begin building your legacy for the future.</p>
                        <button
                            onClick={() => setShowForm(true)}
                            className="text-brand-600 font-bold hover:text-brand-700 hover:underline"
                        >
                            Create First Capsule
                        </button>
                    </div>
                )}

                {capsules.map(capsule => {
                    const unlocked = isUnlocked(capsule.unlockDate);
                    return (
                        <div key={capsule.id} className={`group relative overflow-hidden rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl border flex flex-col h-[320px] ${unlocked ? 'bg-gradient-to-br from-white to-emerald-50/50 border-emerald-100' : 'bg-white border-slate-100'}`}>
                            {/* Decorative unlocked glow */}
                            {unlocked && <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>}

                            <div className="flex justify-between items-start mb-6 relative z-10">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-colors ${unlocked ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                                    {unlocked ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                                </div>
                                <button
                                    onClick={() => handleDelete(capsule.id)}
                                    className="text-slate-300 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-full opacity-0 group-hover:opacity-100"
                                    aria-label="Delete capsule"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="relative z-10 mb-auto">
                                <h3 className="font-bold text-xl text-slate-900 mb-2 truncate font-serif">{capsule.title}</h3>
                                <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>{new Date(capsule.unlockDate).toLocaleDateString()}</span>
                                    </div>
                                    {capsule.recipients && (
                                        <div className="flex items-center gap-2 text-xs text-slate-500">
                                            <Mail className="w-3.5 h-3.5" />
                                            <span className="truncate">To: {capsule.recipients}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className={`mt-6 relative z-10 rounded-2xl p-4 text-sm leading-relaxed overflow-y-auto flex-1 border ${unlocked ? 'bg-white/60 border-emerald-100 text-slate-700 shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-400 italic'}`}>
                                {unlocked ? capsule.message : (
                                    <div className="flex flex-col items-center justify-center h-full text-center">
                                        <Lock className="w-6 h-6 mb-2 opacity-20" />
                                        <span>Time-locked content</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default MemoryCapsules;