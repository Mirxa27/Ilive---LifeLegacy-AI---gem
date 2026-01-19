
import React, { useState } from 'react';
import { Twitter, Linkedin, Instagram, Check, X, Shield, RefreshCw, Zap, Lock, Globe, AlertCircle, MessageSquare, User, Sparkles, Fingerprint, Database } from 'lucide-react';
import { SocialConnection, SocialPermissions } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import StorageService, { PersonaTrainingService } from '../services/storageService';
import { generateSocialReply } from '../services/geminiService';

declare var Toastify: any;

interface SocialConnectorProps {
    connections: SocialConnection[];
    onUpdate: (connections: SocialConnection[]) => void;
    onClose: () => void;
}

const PLATFORMS: { id: SocialConnection['platform'], name: string, icon: any, color: string, description: string, manifest: string[] }[] = [
    { 
        id: 'twitter', 
        name: 'X (Twitter)', 
        icon: Twitter, 
        color: 'bg-black text-white',
        description: 'Analyzes public discourse for linguistic quirks and opinion mapping.',
        manifest: ['Speech Cadence', 'Public Opinions', 'Interaction Bias']
    },
    { 
        id: 'linkedin', 
        name: 'LinkedIn', 
        icon: Linkedin, 
        color: 'bg-blue-600 text-white',
        description: 'Syncs professional trajectory and high-level worldview.',
        manifest: ['Career Logic', 'Professional Mask', 'Value Recognition']
    },
    { 
        id: 'instagram', 
        name: 'Instagram', 
        icon: Instagram, 
        color: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 text-white',
        description: 'Maps visual aesthetics and lifestyle value markers.',
        manifest: ['Visual Aesthetics', 'Lifestyle Triggers', 'Social Engagement']
    },
];

const SocialConnector: React.FC<SocialConnectorProps> = ({ connections = [], onUpdate, onClose }) => {
    const [connecting, setConnecting] = useState<string | null>(null);
    const [handleInput, setHandleInput] = useState('');
    const [testMode, setTestMode] = useState<{platform: string, isOpen: boolean}>({ platform: '', isOpen: false });
    const [testInput, setTestInput] = useState('');
    const [testOutput, setTestOutput] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    const toggleConnection = (platformId: SocialConnection['platform']) => {
        const existing = connections.find(c => c.platform === platformId);
        
        if (existing?.connected) {
            if (confirm(`Sever link with ${platformId}? This will halt real-time identity mirroring.`)) {
                const updated = connections.filter(c => c.platform !== platformId);
                onUpdate(updated);
            }
        } else {
            if (!handleInput) {
                if(typeof Toastify !== 'undefined') Toastify({ text: "Handle Required", style: { background: "#f59e0b" } }).showToast();
                return;
            }
            setConnecting(platformId);
            setTimeout(() => {
                const newConn: SocialConnection = {
                    platform: platformId,
                    connected: true,
                    username: handleInput.startsWith('@') ? handleInput : `@${handleInput}`,
                    permissions: {
                        autoPost: true, // Default to true for the "Agent" experience
                        autoReply: false,
                        mimicStyle: true
                    },
                    lastSync: Date.now()
                };
                const filtered = connections.filter(c => c.platform !== platformId);
                onUpdate([...filtered, newConn]);
                setConnecting(null);
                setHandleInput('');
            }, 1500);
        }
    };

    const updatePermission = (platformId: SocialConnection['platform'], key: keyof SocialPermissions) => {
        const updated = connections.map(c => {
            if (c.platform === platformId) {
                return {
                    ...c,
                    permissions: { ...c.permissions, [key]: !c.permissions[key] }
                };
            }
            return c;
        });
        onUpdate(updated);
    };

    const handleTestReply = async () => {
        if (!testInput.trim()) return;
        setIsGenerating(true);
        setTestOutput('');
        try {
            const profile = StorageService.Profile.getProfile();
            const training = PersonaTrainingService.getAllResponses();
            const reply = await generateSocialReply(profile, training, testInput, testMode.platform);
            setTestOutput(reply);
        } catch (e) {
            if(typeof Toastify !== 'undefined') Toastify({ text: "Mirror Desync", style: { background: "#ef4444" } }).showToast();
        } finally { setIsGenerating(false); }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 30 }}
                className="bg-card rounded-[2.5rem] md:rounded-[3.5rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] border border-border"
            >
                {/* Header */}
                <div className="p-6 md:p-10 border-b border-border flex justify-between items-center bg-muted/20 sticky top-0 z-20 shrink-0">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-black font-serif text-foreground flex items-center gap-3 md:gap-4 tracking-tighter">
                            <Globe className="w-6 h-6 md:w-8 md:h-8 text-primary" />
                            Synergy Protocol
                        </h2>
                        <p className="text-xs md:text-sm text-muted-foreground mt-2 font-medium">Link your public footprints to your private digital soul.</p>
                    </div>
                    <button onClick={onClose} className="p-3 md:p-4 hover:bg-muted rounded-full transition-all text-muted-foreground hover:text-foreground active:scale-90"><X className="w-6 h-6 md:w-8 md:h-8" /></button>
                </div>

                {/* Content */}
                <div className="p-6 md:p-10 overflow-y-auto space-y-6 scrollbar-hide flex-1">
                    {PLATFORMS.map((platform) => {
                        const conn = connections.find(c => c.platform === platform.id);
                        const isConnected = conn?.connected;
                        const isLoading = connecting === platform.id;

                        return (
                            <motion.div 
                                layout
                                key={platform.id} 
                                className={`border-2 rounded-[2rem] md:rounded-[2.5rem] overflow-hidden transition-all duration-500 ${isConnected ? 'border-primary/20 bg-primary/5' : 'border-border hover:border-primary/40'}`}
                            >
                                <div className="p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                                    <div className="flex items-center gap-4 md:gap-6">
                                        <div className={`w-16 h-16 md:w-20 md:h-20 rounded-[1.5rem] flex items-center justify-center shadow-xl shrink-0 ${platform.color} ring-4 ring-white/10`}>
                                            <platform.icon className="w-8 h-8 md:w-10 md:h-10" />
                                        </div>
                                        <div>
                                            <h3 className="font-black text-foreground text-xl md:text-2xl font-serif tracking-tight flex items-center gap-3">
                                                {platform.name}
                                                {isConnected && <div className="p-1 bg-emerald-500 rounded-full shadow-lg"><Check className="w-2.5 h-2.5 md:w-3 md:h-3 text-white stroke-[4]" /></div>}
                                            </h3>
                                            {isConnected ? (
                                                <p className="text-xs md:text-sm text-primary font-black uppercase tracking-widest mt-1"> Linked: {conn?.username} </p>
                                            ) : (
                                                <p className="text-xs md:text-sm text-muted-foreground max-w-xs font-medium opacity-70">{platform.description}</p>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-col gap-3 min-w-[180px]">
                                        {!isConnected && (
                                            <input 
                                                type="text" 
                                                placeholder="Public Handle..."
                                                value={connecting === platform.id ? '' : (connecting ? '' : handleInput)}
                                                disabled={!!connecting}
                                                onChange={(e) => setHandleInput(e.target.value)}
                                                className="w-full bg-muted border border-border rounded-xl px-5 py-3 text-sm font-black uppercase tracking-widest outline-none focus:ring-4 focus:ring-primary/10 transition-all"
                                            />
                                        )}
                                        <button
                                            onClick={() => toggleConnection(platform.id)}
                                            disabled={isLoading || (connecting && connecting !== platform.id)}
                                            className={`h-12 md:h-14 rounded-2xl text-xs font-black uppercase tracking-[0.2em] transition-all shadow-xl flex items-center justify-center gap-3 ${
                                                isConnected 
                                                ? 'bg-card border-2 border-border text-foreground hover:bg-red-50 hover:text-red-600 hover:border-red-100' 
                                                : 'bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95'
                                            }`}
                                        >
                                            {isLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : isConnected ? 'Sever Link' : 'Initialize Sync'}
                                        </button>
                                    </div>
                                </div>

                                <AnimatePresence>
                                    {isConnected && conn && (
                                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-primary/10">
                                            <div className="p-6 md:p-8 space-y-6">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    {/* Synergy Manifest */}
                                                    <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
                                                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground mb-4 flex items-center gap-2"><Fingerprint className="w-3 h-3" /> Synthesis Manifest</p>
                                                        <div className="flex flex-wrap gap-2">
                                                            {platform.manifest.map(m => <span key={m} className="bg-primary/5 text-primary text-[10px] font-black px-3 py-1.5 rounded-lg border border-primary/10">{m}</span>)}
                                                        </div>
                                                    </div>
                                                    {/* Permissions */}
                                                    <div className="bg-card rounded-2xl border border-border p-6 shadow-sm space-y-4">
                                                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground mb-1 flex items-center gap-2"><Shield className="w-3 h-3" /> Privacy Protocol</p>
                                                        <PermissionToggle label="Style Learning" sub="Map linguistic quirks" checked={conn.permissions.mimicStyle} onChange={() => updatePermission(platform.id, 'mimicStyle')} />
                                                        <PermissionToggle label="Auto-Drafting" sub="Propose posts from journal" checked={conn.permissions.autoPost} onChange={() => updatePermission(platform.id, 'autoPost')} />
                                                        <PermissionToggle label="Ghost Reply" sub="Suggest response drafts" checked={conn.permissions.autoReply} onChange={() => updatePermission(platform.id, 'autoReply')} />
                                                    </div>
                                                </div>
                                                
                                                {conn.permissions.autoReply && (
                                                    <div className="bg-primary/5 p-6 md:p-8 rounded-[2rem] border border-primary/10">
                                                        <div className="flex justify-between items-center mb-6">
                                                            <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2"><Sparkles className="w-4 h-4" /> Real-time Simulation</h4>
                                                            <button onClick={() => setTestMode({ platform: platform.name, isOpen: !testMode.isOpen })} className="text-[10px] font-black uppercase tracking-widest hover:underline">{testMode.isOpen ? 'Close' : 'Launch Simulation'}</button>
                                                        </div>
                                                        {testMode.isOpen && (
                                                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                                                                <div className="relative">
                                                                    <input type="text" value={testInput} onChange={(e) => setTestInput(e.target.value)} className="w-full bg-background border border-border rounded-xl px-6 py-4 text-sm font-medium outline-none focus:ring-4 focus:ring-primary/5 pr-16" placeholder={`Input a post from ${platform.name}...`} />
                                                                    <button onClick={handleTestReply} disabled={isGenerating || !testInput} className="absolute right-2 top-2 bottom-2 aspect-square rounded-lg bg-primary text-white flex items-center justify-center disabled:opacity-50"><RefreshCw className={`w-5 h-5 ${isGenerating ? 'animate-spin' : ''}`} /></button>
                                                                </div>
                                                                {testOutput && (
                                                                    <div className="p-6 bg-background rounded-2xl border-2 border-primary/20 shadow-xl relative animate-slide-up">
                                                                        <div className="absolute -top-3 left-6 px-3 bg-primary text-white text-[9px] font-black uppercase tracking-widest rounded-full h-6 flex items-center">Mirror Response</div>
                                                                        <p className="text-base text-foreground font-serif italic leading-relaxed pt-2">"{testOutput}"</p>
                                                                    </div>
                                                                )}
                                                            </motion.div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        );
                    })}
                </div>
                
                <div className="p-6 md:p-8 border-t border-border bg-muted/20 text-center shrink-0">
                    <p className="text-[9px] md:text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em] flex items-center justify-center gap-3">
                        <Lock className="w-3.5 h-3.5" /> Local-First Isolation Policy • No Data Leaves This Vault
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

const PermissionToggle = ({ label, sub, checked, onChange }: { label: string, sub: string, checked: boolean, onChange: () => void }) => (
    <div className="flex items-center justify-between">
        <div>
            <p className="font-black text-xs text-foreground uppercase tracking-wider">{label}</p>
            <p className="text-[10px] text-muted-foreground font-medium">{sub}</p>
        </div>
        <div onClick={onChange} className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-all duration-300 ${checked ? 'bg-primary shadow-[0_0_10px_rgba(var(--primary),0.3)]' : 'bg-muted'}`}>
            <motion.div className="w-4 h-4 bg-white rounded-full shadow-md" animate={{ x: checked ? 24 : 0 }} />
        </div>
    </div>
);

export default SocialConnector;
