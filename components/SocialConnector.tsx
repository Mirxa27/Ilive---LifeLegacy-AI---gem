

import React, { useState } from 'react';
import { Twitter, Linkedin, Instagram, Facebook, Check, X, Shield, RefreshCw, Zap, Lock, Globe } from 'lucide-react';
import { UserProfileData, SocialConnection } from '../types';
import { motion } from 'framer-motion';

interface SocialConnectorProps {
    connections: SocialConnection[];
    onUpdate: (connections: SocialConnection[]) => void;
    onClose: () => void;
}

const PLATFORMS = [
    { id: 'twitter', name: 'X (Twitter)', icon: Twitter, color: 'bg-black text-white' },
    { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'bg-blue-600 text-white' },
    { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 text-white' },
];

const SocialConnector: React.FC<SocialConnectorProps> = ({ connections = [], onUpdate, onClose }) => {
    const [connecting, setConnecting] = useState<string | null>(null);

    const toggleConnection = (platformId: any) => {
        const existing = connections.find(c => c.platform === platformId);
        
        if (existing?.connected) {
            // Disconnect
            if (confirm(`Disconnect ${platformId}? This will revoke persona access.`)) {
                const updated = connections.filter(c => c.platform !== platformId);
                onUpdate(updated);
            }
        } else {
            // Connect Mock Flow
            setConnecting(platformId);
            setTimeout(() => {
                const newConn: SocialConnection = {
                    platform: platformId,
                    connected: true,
                    username: `@user_${platformId}`,
                    permissions: {
                        autoPost: false,
                        autoReply: false,
                        mimicStyle: true
                    },
                    lastSync: Date.now()
                };
                // Remove potential duplicates just in case
                const filtered = connections.filter(c => c.platform !== platformId);
                onUpdate([...filtered, newConn]);
                setConnecting(null);
            }, 1500);
        }
    };

    const updatePermission = (platformId: any, key: keyof SocialConnection['permissions']) => {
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

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
                {/* Header */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <div>
                        <h2 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2">
                            <Globe className="w-6 h-6 text-brand-600" />
                            Social Autonomy
                        </h2>
                        <p className="text-sm text-slate-500">Connect platforms to let your persona learn and interact.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto space-y-6">
                    {PLATFORMS.map((platform) => {
                        const conn = connections.find(c => c.platform === platform.id);
                        const isConnected = conn?.connected;
                        const isLoading = connecting === platform.id;

                        return (
                            <div key={platform.id} className={`border rounded-2xl transition-all duration-300 ${isConnected ? 'border-brand-200 bg-brand-50/30' : 'border-slate-200 hover:border-slate-300'}`}>
                                <div className="p-5 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${platform.color}`}>
                                            <platform.icon className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-lg">{platform.name}</h3>
                                            {isConnected ? (
                                                <p className="text-xs text-brand-600 font-bold flex items-center gap-1">
                                                    <Check className="w-3 h-3" /> Connected as {conn?.username}
                                                </p>
                                            ) : (
                                                <p className="text-xs text-slate-400">Not connected</p>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => toggleConnection(platform.id)}
                                        disabled={isLoading}
                                        className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm ${
                                            isConnected 
                                            ? 'bg-white border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-100' 
                                            : 'bg-slate-900 text-white hover:bg-slate-800'
                                        }`}
                                    >
                                        {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : isConnected ? 'Disconnect' : 'Connect'}
                                    </button>
                                </div>

                                {/* Permissions Drawer */}
                                {isConnected && conn && (
                                    <div className="px-5 pb-5 pt-0 animate-slide-up">
                                        <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
                                            <div className="flex items-center gap-2 mb-4 text-xs font-bold uppercase tracking-widest text-slate-400">
                                                <Shield className="w-3 h-3" /> Persona Permissions
                                            </div>
                                            
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg ${conn.permissions.mimicStyle ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-400'}`}>
                                                            <Zap className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-sm text-slate-700">Learning Mode</p>
                                                            <p className="text-xs text-slate-400">Analyze posts to mimic style</p>
                                                        </div>
                                                    </div>
                                                    <Toggle 
                                                        checked={conn.permissions.mimicStyle} 
                                                        onChange={() => updatePermission(platform.id, 'mimicStyle')} 
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between opacity-50 pointer-events-none" title="Coming Soon">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg bg-slate-100 text-slate-400`}>
                                                            <RefreshCw className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-sm text-slate-700">Auto-Reply (Beta)</p>
                                                            <p className="text-xs text-slate-400">Persona drafts responses</p>
                                                        </div>
                                                    </div>
                                                    <Lock className="w-4 h-4 text-slate-300" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                
                <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-3xl">
                    <p className="text-xs text-center text-slate-400">
                        <Lock className="w-3 h-3 inline mr-1" />
                        Permissions are handled securely. You retain full ownership of connected accounts.
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

const Toggle = ({ checked, onChange }: { checked: boolean, onChange: () => void }) => (
    <div 
        onClick={onChange}
        className={`w-12 h-7 rounded-full p-1 cursor-pointer transition-colors duration-300 ${checked ? 'bg-brand-500' : 'bg-slate-200'}`}
    >
        <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${checked ? 'translate-x-5' : 'translate-x-0'}`}></div>
    </div>
);

export default SocialConnector;