
import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Mic, Video, Hourglass, Shield, Fingerprint, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from './Logo';
import StorageService from '../services/storageService';
import { Button, Input } from './ui';

interface LandingPageProps {
    onLoginSuccess: () => void;
}

declare global {
    interface Window {
        VANTA: any;
    }
}

const LandingPage: React.FC<LandingPageProps> = ({ onLoginSuccess }) => {
    const [showAuth, setShowAuth] = useState(false);
    const [isSignUp, setIsSignUp] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    
    // Vanta Ref
    const vantaRef = useRef<HTMLDivElement>(null);
    const [vantaEffect, setVantaEffect] = useState<any>(null);

    useEffect(() => {
        const initVanta = () => {
             if (!vantaEffect && vantaRef.current && window.VANTA) {
                try {
                    const effect = window.VANTA.WAVES({
                        el: vantaRef.current,
                        mouseControls: true,
                        touchControls: true,
                        gyroControls: false,
                        minHeight: 200.00,
                        minWidth: 200.00,
                        scale: 1.00,
                        scaleMobile: 1.00,
                        color: 0x0f172a, // Darker blue/black
                        shininess: 25.00,
                        waveHeight: 20.00,
                        waveSpeed: 0.6,
                        zoom: 0.75
                    });
                    setVantaEffect(effect);
                } catch (e) {
                    console.error("Vanta initialization failed", e);
                }
            }
        };

        if (window.VANTA) {
            initVanta();
        } else {
            const interval = setInterval(() => {
                if (window.VANTA) {
                    initVanta();
                    clearInterval(interval);
                }
            }, 100);
            return () => clearInterval(interval);
        }

        return () => {
            if (vantaEffect) vantaEffect.destroy();
        };
    }, [vantaEffect]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;
        const userName = name || 'Legacy User';
        StorageService.Auth.login(userName, email);
        onLoginSuccess();
    };

    // Animation Variants
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { 
            opacity: 1, 
            transition: { 
                staggerChildren: 0.15,
                delayChildren: 0.3
            } 
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: { 
            opacity: 1, 
            y: 0, 
            transition: { type: "spring", stiffness: 50, damping: 20 } 
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col font-sans relative text-white overflow-hidden">
            
            {/* Vanta Background */}
            <div ref={vantaRef} id="vanta-bg" className="absolute inset-0 z-0 opacity-50 pointer-events-none"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent z-0 pointer-events-none"></div>

            {/* Main Content */}
            <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 text-center">
                
                <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="flex flex-col items-center max-w-2xl mx-auto"
                >
                    <motion.div variants={itemVariants} className="mb-10 scale-125">
                        <Logo size="xl" animated={true} />
                    </motion.div>

                    <motion.h1 
                        variants={itemVariants}
                        className="text-5xl md:text-7xl font-bold font-serif mb-6 leading-none tracking-tight drop-shadow-2xl"
                    >
                        Your Story,<br/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-legacy-gold via-amber-200 to-legacy-gold animate-gradient-x">Immortalized.</span>
                    </motion.h1>
                    
                    <motion.p 
                        variants={itemVariants}
                        className="text-lg md:text-xl text-slate-300 mb-12 max-w-md mx-auto leading-relaxed font-light"
                    >
                        Construct a living digital legacy. Connect your social worlds, preserve your voice, and let your persona live forever.
                    </motion.p>

                    <motion.div variants={itemVariants} className="w-full max-w-sm space-y-4">
                        <Button 
                            onClick={() => { setShowAuth(true); setIsSignUp(true); }}
                            className="w-full bg-gradient-to-r from-legacy-gold to-amber-600 hover:from-legacy-gold/90 hover:to-amber-600/90 text-white font-bold h-16 rounded-2xl text-lg shadow-[0_0_30px_rgba(180,148,31,0.3)] border border-white/20 backdrop-blur-sm transition-transform active:scale-95"
                        >
                            Begin Your Legacy <ArrowRight className="ml-2 w-5 h-5" />
                        </Button>
                        <button 
                            onClick={() => { setShowAuth(true); setIsSignUp(false); }}
                            className="text-sm text-slate-400 font-medium hover:text-white transition-colors py-2"
                        >
                            Already have a vault? <span className="underline decoration-slate-600 underline-offset-4">Sign In</span>
                        </button>
                    </motion.div>

                    {/* Features Grid */}
                    <motion.div 
                        variants={itemVariants}
                        className="grid grid-cols-4 gap-4 mt-16 max-w-lg w-full px-4"
                    >
                        {[
                            { icon: Mic, label: "Voice" },
                            { icon: Globe, label: "Social" },
                            { icon: Fingerprint, label: "Persona" },
                            { icon: Shield, label: "Vault" }
                        ].map((feature, idx) => (
                            <div key={idx} className="flex flex-col items-center gap-3 text-slate-400 group cursor-default">
                                <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shadow-lg group-hover:bg-white/10 group-hover:border-legacy-gold/30 transition-all duration-300">
                                    <feature.icon className="w-6 h-6 group-hover:text-legacy-gold transition-colors" />
                                </div>
                                <span className="text-[10px] uppercase font-bold tracking-widest opacity-60 group-hover:opacity-100 transition-opacity">{feature.label}</span>
                            </div>
                        ))}
                    </motion.div>
                </motion.div>
            </main>

            {/* Auth Drawer */}
            <AnimatePresence>
                {showAuth && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md" 
                            onClick={() => setShowAuth(false)}
                        ></motion.div>
                        
                        <motion.div 
                            initial={{ y: "100%", opacity: 0.5 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: "100%", opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="bg-slate-900/90 border border-white/10 shadow-2xl w-full max-w-md p-8 relative z-10 rounded-t-3xl sm:rounded-3xl backdrop-blur-xl"
                        >
                            <div className="w-12 h-1.5 bg-slate-700/50 rounded-full mx-auto mb-8 sm:hidden"></div>
                            
                            <div className="text-center mb-8">
                                <h2 className="text-3xl font-bold font-serif text-white mb-2">{isSignUp ? 'Create Legacy' : 'Welcome Back'}</h2>
                                <p className="text-slate-400 text-sm">
                                    {isSignUp ? 'Initialize your secure digital vault.' : 'Authenticate to access your persona.'}
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-5">
                                {isSignUp && (
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Identity</label>
                                        <Input 
                                            type="text" 
                                            required 
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="bg-black/30 border-slate-700 text-white placeholder:text-slate-600 h-14 rounded-xl focus:border-legacy-gold/50 focus:ring-legacy-gold/20"
                                            placeholder="Full Name"
                                        />
                                    </div>
                                )}
                                <div className="space-y-1">
                                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 ml-1">Credentials</label>
                                    <Input 
                                        type="email" 
                                        required 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="bg-black/30 border-slate-700 text-white placeholder:text-slate-600 h-14 rounded-xl focus:border-legacy-gold/50 focus:ring-legacy-gold/20"
                                        placeholder="Email Address"
                                    />
                                </div>

                                <Button type="submit" className="w-full bg-white text-slate-900 hover:bg-slate-200 h-14 rounded-xl font-bold text-lg mt-4 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
                                    {isSignUp ? 'Initialize Vault' : 'Unlock Access'}
                                </Button>
                            </form>

                            <div className="mt-8 text-center pt-6 border-t border-white/5">
                                <button 
                                    onClick={() => setIsSignUp(!isSignUp)}
                                    className="text-sm text-slate-400 hover:text-white font-medium transition-colors"
                                >
                                    {isSignUp ? "Already initialized? Sign In" : "New user? Create Account"}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LandingPage;
