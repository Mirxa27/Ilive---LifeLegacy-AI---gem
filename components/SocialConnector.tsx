
import React, { useState } from 'react';
import { Twitter, Linkedin, Instagram, Check, X, Shield, RefreshCw, Zap, Lock, Globe, AlertCircle, MessageSquare } from 'lucide-react';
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

const PLATFORMS: { id: SocialConnection['platform'], name: string, icon: any, color: string, description: string }[] = [
    { 
        id: 'twitter', 
        name: 'X (Twitter)', 
        icon: Twitter, 
        color: 'bg-black text-white',
        description: 'Analyzes your tweets for tone, opinions, and debate style.'
    },
    { 
        id: 'linkedin', 
        name: 'LinkedIn', 
        icon: Linkedin, 
        color: 'bg-blue-600 text-white',
        description: 'Learns your professional history and career achievements.'
    },
    { 
        id: 'instagram', 
        name: 'Instagram', 
        icon: Instagram, 
        color: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 text-white',
        description: 'Understands your visual aesthetics and lifestyle interests.'
    },
];

const SocialConnector: React.FC<SocialConnectorProps> = ({ connections = [], onUpdate, onClose }) => {
    const [connecting, setConnecting] = useState<string | null>(null);
    const [testMode, setTestMode] = useState<{platform: string, isOpen: boolean}>({ platform: '', isOpen: false });
    const [testInput, setTestInput] = useState('');
    const [testOutput, setTestOutput] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    const toggleConnection = (platformId: SocialConnection['platform']) => {
        const existing = connections.find(c => c.platform === platformId);
        
        if (existing?.connected) {
            if (confirm(`Are you sure you want to disconnect ${platformId}?`)) {
                const updated = connections.filter(c => c.platform !== platformId);
                onUpdate(updated);
            }
        } else {
            setConnecting(platformId);
            setTimeout(() => {
                const newConn: SocialConnection = {
                    platform: platformId,
                    connected: true,
                    username: `@user_${platformId}`,
                    permissions: {
                        autoPost: false,
                        autoReply: false, // Default off, user must enable
                        mimicStyle: true
                    },
                    lastSync: Date.now()
                };
                const filtered = connections.filter(c => c.platform !== platformId);
                onUpdate([...filtered, newConn]);
                setConnecting(null);
            }, 1500);
        }
    };

    const updatePermission = (platformId: SocialConnection['platform'], key: keyof SocialPermissions) => {
        const updated = connections.map(c => {
            if (c.platform === platformId) {
                return {
                    ...c,
                    permissions: {
                        ...c.permissions,
                        [key]: !c.permissions[key]
                    }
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
            console.error(e);
            if(typeof Toastify !== 'undefined') Toastify({ text: "Simulation failed", style: { background: "#ef4444" } }).showToast();
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
            >
                {/* Header */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/80 backdrop-blur-sm sticky top-0 z-10">
                    <div>
                        <h2 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2">
                            <Globe className="w-6 h-6 text-brand-600" />
                            Social Autonomy
                        </h2>
                        <p className="text-sm text-slate-500 mt-1">Connect platforms to let your persona learn your authentic voice.</p>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto space-y-4">
                    {PLATFORMS.map((platform) => {
                        const conn = connections.find(c => c.platform === platform.id);
                        const isConnected = conn?.connected;
                        const isLoading = connecting === platform.id;

                        return (
                            <motion.div 
                                layout
                                key={platform.id} 
                                className={`border rounded-3xl overflow-hidden transition-all duration-300 ${isConnected ? 'border-brand-200 bg-brand-50/20' : 'border-slate-200 hover:border-slate-300'}`}
                            >
                                <div className="p-5 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm shrink-0 ${platform.color}`}>
                                            <platform.icon className="w-7 h-7" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                                                {platform.name}
                                                {isConnected && <Check className="w-4 h-4 text-emerald-500 stroke-[3]" />}
                                            </h3>
                                            {isConnected ? (
                                                <p className="text-sm text-brand-700 font-medium">
                                                    Connected as {conn?.username}
                                                </p>
                                            ) : (
                                                <p className="text-sm text-slate-500">{platform.description}</p>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => toggleConnection(platform.id)}
                                        disabled={isLoading}
                                        className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm min-w-[120px] flex items-center justify-center ${
                                            isConnected 
                                            ? 'bg-white border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-100' 
                                            : 'bg-slate-900 text-white hover:bg-slate-800 hover:-translate-y-0.5 active:scale-95'
                                        }`}
                                    >
                                        {isLoading ? (
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                        ) : isConnected ? 'Disconnect' : 'Connect'}
                                    </button>
                                </div>

                                {/* Permissions Drawer */}
                                <AnimatePresence>
                                    {isConnected && conn && (
                                        <motion.div 
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-5 pb-5 pt-2 space-y-4">
                                                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-4">
                                                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 border-b border-slate-50 pb-2">
                                                        <Shield className="w-3 h-3" /> Persona Access Level
                                                    </div>
                                                    
                                                    {/* Mimic Style Toggle */}
                                                    <div className="flex items-center justify-between group">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`p-2 rounded-xl transition-colors ${conn.permissions.mimicStyle ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-400'}`}>
                                                                <Zap className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-sm text-slate-800">Learning Mode</p>
                                                                <p className="text-xs text-slate-500">Analyze posts to mimic writing style & tone</p>
                                                            </div>
                                                        </div>
                                                        <Toggle 
                                                            checked={conn.permissions.mimicStyle} 
                                                            onChange={() => updatePermission(platform.id, 'mimicStyle')} 
                                                        />
                                                    </div>

                                                    {/* Auto-Reply Toggle */}
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`p-2 rounded-xl transition-colors ${conn.permissions.autoReply ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                                                                <MessageSquare className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-sm text-slate-800 flex items-center gap-2">
                                                                    Auto-Engagement
                                                                </p>
                                                                <p className="text-xs text-slate-500">Allow persona to draft replies automatically</p>
                                                            </div>
                                                        </div>
                                                        <Toggle 
                                                            checked={conn.permissions.autoReply} 
                                                            onChange={() => updatePermission(platform.id, 'autoReply')} 
                                                        />
                                                    </div>
                                                    
                                                    {conn.permissions.autoReply && (
                                                        <button 
                                                            onClick={() => setTestMode({ platform: platform.name, isOpen: !testMode.isOpen })}
                                                            className="w-full text-xs font-bold text-brand-600 bg-brand-50 py-2 rounded-lg hover:bg-brand-100 transition-colors"
                                                        >
                                                            Test Autonomy Simulation
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Testing Playground */}
                                                {testMode.isOpen && testMode.platform === platform.name && (
                                                    <motion.div 
                                                        initial={{ opacity: 0, y: -10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        className="bg-slate-50 p-4 rounded-2xl border border-slate-200"
                                                    >
                                                        <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Simulate Incoming Post</h4>
                                                        <input 
                                                            type="text" 
                                                            value={testInput}
                                                            onChange={(e) => setTestInput(e.target.value)}
                                                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm mb-3 focus:ring-2 focus:ring-brand-500 outline-none"
                                                            placeholder={`Paste a sample ${platform.name} post...`}
                                                        />
                                                        <button 
                                                            onClick={handleTestReply}
                                                            disabled={isGenerating || !testInput}
                                                            className="bg-brand-600 text-white text-xs font-bold px-4 py-2 rounded-lg disabled:opacity-50 flex items-center gap-2"
                                                        >
                                                            {isGenerating && <RefreshCw className="w-3 h-3 animate-spin" />}
                                                            Generate Persona Reply
                                                        </button>
                                                        
                                                        {testOutput && (
                                                            <div className="mt-3 p-3 bg-white border border-brand-200 rounded-lg shadow-sm">
                                                                <p className="text-xs font-bold text-brand-600 mb-1">Generated Response:</p>
                                                                <p className="text-sm text-slate-800 italic">"{testOutput}"</p>
                                                            </div>
                                                        )}
                                                    </motion.div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        );
                    })}
                </div>
                
                <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-3xl">
                    <p className="text-xs text-center text-slate-500 flex items-center justify-center gap-2">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Permissions are handled securely on-device. You retain full ownership of connected accounts.
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

const Toggle = ({ checked, onChange }: { checked: boolean, onChange: () => void }) => (
    <div 
        onClick={onChange}
        className={`w-12 h-7 rounded-full p-1 cursor-pointer transition-colors duration-300 ${checked ? 'bg-brand-500' : 'bg-slate-200 hover:bg-slate-300'}`}
    >
        <motion.div 
            className="w-5 h-5 bg-white rounded-full shadow-md"
            animate={{ x: checked ? 20 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
    </div>
);

export default SocialConnector;
