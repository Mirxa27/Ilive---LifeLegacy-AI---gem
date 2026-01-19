
import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Mic, Video, Shield, Globe, Sparkles, Lock, Zap, BrainCircuit, History, X, Database, LogIn } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import * as THREE from 'three'; // Import Three.js for Vanta
import Logo from './Logo';
import StorageService from '../services/storageService';
import { Button, Input } from './ui';

interface LandingPageProps {
    onLoginSuccess: () => void;
    onNavigate?: (view: string) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLoginSuccess, onNavigate }) => {
    const [showAuth, setShowAuth] = useState(false);
    const [isSignUp, setIsSignUp] = useState(true);
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    
    // Vanta Ref
    const vantaRef = useRef<HTMLDivElement>(null);
    const [vantaEffect, setVantaEffect] = useState<any>(null);

    // Scroll & Motion
    const { scrollY } = useScroll();
    const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);
    const heroScale = useTransform(scrollY, [0, 500], [1, 0.95]);
    const navBackground = useTransform(scrollY, [0, 100], ["rgba(2, 6, 23, 0)", "rgba(2, 6, 23, 0.8)"]);
    const navBorder = useTransform(scrollY, [0, 100], ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.05)"]);

    useEffect(() => {
        const initVanta = () => {
             // Shim THREE for Vanta which requires it on window
             if (typeof window !== 'undefined' && !window.THREE) {
                 window.THREE = THREE;
             }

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
                        color: 0x020617, // Deep Obsidian
                        shininess: 45.00,
                        waveHeight: 20.00,
                        waveSpeed: 0.3,
                        zoom: 0.65,
                        THREE: THREE // Also pass explicitly if Vanta supports it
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
        if (isForgotPassword) {
            if (typeof window.Toastify !== 'undefined') window.Toastify({ text: "Recovery Signal Broadcasted.", style: { background: "#3b82f6" } }).showToast();
            setIsForgotPassword(false);
            return;
        }
        if (!email) return;
        const userName = name || 'Legacy User';
        StorageService.Auth.login(userName, email);
        onLoginSuccess();
    };

    const fadeInUp = {
        hidden: { opacity: 0, y: 40 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } }
    };

    return (
        <div className="min-h-screen bg-[#020617] font-sans text-white overflow-x-hidden selection:bg-legacy-gold/30 selection:text-legacy-gold">
            
            {/* Navigation Overlay */}
            <motion.nav 
                style={{ backgroundColor: navBackground, borderColor: navBorder }}
                className="fixed top-0 left-0 right-0 z-[100] px-6 md:px-12 py-4 md:py-6 flex justify-between items-center backdrop-blur-xl transition-all border-b"
            >
                <div className="flex items-center gap-2">
                    <Logo size="sm" animated={true} variant="default" className="text-white scale-90 md:scale-100" />
                </div>
                <div className="flex items-center gap-4 md:gap-8">
                    <button 
                        onClick={() => { setShowAuth(true); setIsSignUp(false); setIsForgotPassword(false); }} 
                        className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 hover:text-white transition-colors flex items-center gap-2"
                    >
                        <span className="hidden md:inline">Access Vault</span>
                        <LogIn className="w-4 h-4 md:hidden" />
                    </button>
                    <button 
                        onClick={() => { setShowAuth(true); setIsSignUp(true); setIsForgotPassword(false); }} 
                        className="group relative bg-white text-slate-950 px-5 md:px-8 py-2.5 md:py-3 rounded-full text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:bg-legacy-gold hover:text-white shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                    >
                        <span className="relative z-10">Initialize</span>
                    </button>
                </div>
            </motion.nav>

            {/* --- HERO SECTION --- */}
            <section className="relative h-screen flex flex-col items-center justify-center text-center px-4 overflow-hidden">
                <div ref={vantaRef} className="absolute inset-0 z-0 opacity-60 mix-blend-soft-light"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent z-[1] pointer-events-none"></div>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(180,148,31,0.05)_0%,transparent_60%)] z-[1] pointer-events-none"></div>
                
                <motion.div 
                    style={{ opacity: heroOpacity, scale: heroScale }}
                    className="relative z-10 max-w-6xl mx-auto flex flex-col items-center w-full"
                >
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1 }}
                        className="mb-6 md:mb-8 px-5 py-2 bg-white/5 border border-white/10 rounded-full backdrop-blur-md shadow-2xl"
                    >
                        <span className="text-[9px] uppercase font-black tracking-[0.3em] text-legacy-gold flex items-center gap-2">
                            <Sparkles className="w-3 h-3" /> Consciousness OS v1.0
                        </span>
                    </motion.div>

                    <motion.h1 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                        className="text-5xl sm:text-6xl md:text-[8rem] lg:text-[10rem] font-bold font-serif mb-6 leading-[0.9] tracking-tighter"
                    >
                        <span className="block text-white drop-shadow-2xl">Immortality</span>
                        <span className="block text-transparent bg-clip-text bg-gradient-to-b from-legacy-gold via-[#F9F1D8] to-[#806600]">By Design.</span>
                    </motion.h1>
                    
                    <motion.p 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6, duration: 1.5 }}
                        className="text-base sm:text-lg md:text-2xl text-slate-400 mb-10 md:mb-14 max-w-2xl mx-auto font-light leading-relaxed px-6 font-serif italic"
                    >
                        "A secure neural architecture for your digital soul. Preserve your voice, wisdom, and memories in a private, time-proof vault."
                    </motion.p>

                    <motion.div 
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 1 }}
                        className="flex flex-col sm:flex-row gap-6 w-full max-w-md px-4"
                    >
                        <Button 
                            onClick={() => { setShowAuth(true); setIsSignUp(true); }}
                            className="w-full bg-white text-slate-950 hover:bg-legacy-gold hover:text-white font-black h-14 md:h-16 rounded-2xl text-sm uppercase tracking-widest shadow-[0_0_50px_rgba(255,255,255,0.1)] transition-all hover:scale-[1.02] active:scale-95 group"
                        >
                            Initiate Sequence <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </motion.div>
                </motion.div>

                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    transition={{ delay: 2.5, duration: 2 }}
                    className="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 text-slate-500 text-[9px] uppercase tracking-[0.5em]"
                >
                    <span>Scroll to Discover</span>
                    <div className="w-px h-12 md:h-16 bg-gradient-to-b from-legacy-gold to-transparent"></div>
                </motion.div>
            </section>

            {/* --- TECHNOLOGY SHOWCASE --- */}
            <section className="relative z-10 py-24 md:py-40 px-6 bg-[#020617] border-t border-white/5">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-32 items-center">
                        <motion.div 
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, margin: "-100px" }}
                            variants={fadeInUp}
                        >
                            <span className="text-legacy-gold font-bold text-xs uppercase tracking-[0.3em] mb-4 block">The Core Engine</span>
                            <h2 className="text-4xl md:text-7xl font-serif font-bold mb-8 md:mb-10 leading-[1] tracking-tight">
                                Beyond the <br/>
                                <span className="text-slate-600">Static Record.</span>
                            </h2>
                            <p className="text-lg md:text-xl text-slate-400 mb-10 md:mb-12 leading-relaxed font-light">
                                Your life isn't just data—it is a frequency. Ilive utilizes advanced multimodal synthesis to weave your disparate digital footprints into a coherent, interactive consciousness that can speak, think, and evolve.
                            </p>
                            
                            <div className="space-y-8 md:space-y-10">
                                {[
                                    { icon: Shield, title: "Sovereign Identity", desc: "Your essence never leaves your hardware. Local-first encryption is our immutable baseline." },
                                    { icon: Database, title: "Multimodal Synthesis", desc: "Unifies imagery, vocal timbre, and narrative text into a singular, responsive persona." }
                                ].map((item, i) => (
                                    <div key={i} className="flex gap-6 md:gap-8 group">
                                        <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-white/5 flex items-center justify-center border border-white/10 text-legacy-gold group-hover:bg-legacy-gold group-hover:text-white transition-all shadow-lg group-hover:shadow-legacy-gold/20 shrink-0">
                                            <item.icon className="w-7 h-7 md:w-8 md:h-8" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-lg md:text-xl mb-2 font-serif">{item.title}</h4>
                                            <p className="text-sm md:text-base text-slate-500 leading-relaxed max-w-sm">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 relative">
                            <div className="absolute inset-0 bg-legacy-gold/5 blur-[150px] rounded-full"></div>
                            {[
                                { icon: BrainCircuit, title: "Neural Mapping", desc: "Decodes your cognitive patterns through deep, reflective dialogue." },
                                { icon: Mic, title: "Acoustic DNA", desc: "Preserves the unique timbre, cadence, and emotion of your natural speech." },
                                { icon: Video, title: "Temporal Cinema", desc: "Reanimate static moments into high-fidelity cinematic motion." },
                                { icon: History, title: "Ancestral Bridge", desc: "A continuity link for future generations, accessible in perpetuity." }
                            ].map((item, i) => (
                                <motion.div 
                                    key={i}
                                    initial={{ opacity: 0, y: 30 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.1 }}
                                    className="relative z-10 p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] bg-white/[0.02] border border-white/5 backdrop-blur-3xl hover:bg-white/[0.05] transition-all group hover:-translate-y-2 hover:shadow-2xl"
                                >
                                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-legacy-gold/10 flex items-center justify-center text-legacy-gold mb-6 md:mb-8 group-hover:scale-110 transition-transform">
                                        <item.icon className="w-6 h-6 md:w-7 md:h-7" />
                                    </div>
                                    <h3 className="font-bold text-lg md:text-xl mb-3 md:mb-4 group-hover:text-legacy-gold transition-colors font-serif">{item.title}</h3>
                                    <p className="text-xs md:text-sm text-slate-500 leading-relaxed font-medium">{item.desc}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* --- FOOTER --- */}
            <footer className="relative z-10 py-24 md:py-32 border-t border-white/5 bg-[#020617] px-6">
                <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
                    <Logo size="lg" animated={true} variant="icon" className="mb-10 md:mb-12 scale-110 md:scale-125" />
                    <h3 className="text-3xl md:text-5xl font-serif font-bold mb-12 md:mb-16 tracking-tight">Built for the Infinite.</h3>
                    
                    <div className="flex flex-wrap justify-center gap-x-12 gap-y-6 text-center mb-20 opacity-60">
                        <button onClick={() => onNavigate?.('PRIVACY')} className="text-[9px] md:text-[10px] uppercase font-black tracking-[0.3em] hover:text-legacy-gold transition-colors">Manifest</button>
                        <button onClick={() => onNavigate?.('TERMS')} className="text-[9px] md:text-[10px] uppercase font-black tracking-[0.3em] hover:text-legacy-gold transition-colors">Protocol</button>
                        <span className="text-[9px] md:text-[10px] uppercase font-black tracking-[0.3em] text-slate-600 cursor-default">Redundancy</span>
                        <span className="text-[9px] md:text-[10px] uppercase font-black tracking-[0.3em] text-slate-600 cursor-default">Evolution</span>
                    </div>
                    
                    <p className="text-slate-700 text-[9px] md:text-[10px] uppercase font-bold tracking-[0.2em]">
                        &copy; {new Date().getFullYear()} Ilive. Digital Consciousness Preserved.
                    </p>
                </div>
            </footer>

            {/* --- AUTH MODAL --- */}
            <AnimatePresence>
                {showAuth && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-950/90 backdrop-blur-3xl" 
                            onClick={() => setShowAuth(false)}
                        ></motion.div>
                        
                        <motion.div 
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="bg-[#0f172a] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)] w-full max-w-lg relative z-10 rounded-[2.5rem] md:rounded-[3rem] overflow-hidden"
                        >
                            <div className="h-1.5 bg-gradient-to-r from-legacy-gold via-white to-legacy-gold"></div>
                            
                            <div className="p-8 md:p-12">
                                <button onClick={() => setShowAuth(false)} className="absolute top-6 right-6 md:top-8 md:right-8 p-3 bg-white/5 hover:bg-white/10 rounded-full text-slate-500 hover:text-white transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                                
                                <div className="text-center mb-10 md:mb-12">
                                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-[1.5rem] md:rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6 md:mb-8 shadow-2xl">
                                        {isForgotPassword ? <History className="w-8 h-8 md:w-10 md:h-10 text-blue-400" /> : isSignUp ? <Lock className="w-8 h-8 md:w-10 md:h-10 text-legacy-gold" /> : <Shield className="w-8 h-8 md:w-10 md:h-10 text-legacy-gold" />}
                                    </div>
                                    <h2 className="text-3xl md:text-4xl font-bold font-serif text-white mb-3 md:mb-4 tracking-tight">
                                        {isForgotPassword ? 'Reset Link' : isSignUp ? 'Identity Sync' : 'Access Vault'}
                                    </h2>
                                    <p className="text-slate-400 font-medium text-xs md:text-sm max-w-xs mx-auto leading-relaxed">
                                        {isForgotPassword 
                                            ? "Broadcast a secure recovery signal to your registered contact point."
                                            : isSignUp 
                                                ? 'Initialize your secure digital vault and begin the archival process.' 
                                                : 'Decrypt your local storage and resume your session.'}
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                                    {!isForgotPassword && isSignUp && (
                                        <div className="relative">
                                            <Input 
                                                type="text" 
                                                required 
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                className="bg-white/5 border-white/10 text-white h-14 md:h-16 rounded-2xl px-6 focus:bg-white/10 transition-all text-base md:text-lg placeholder:text-slate-600 font-medium"
                                                placeholder="Designation Name"
                                            />
                                        </div>
                                    )}
                                    <div className="relative">
                                        <Input 
                                            type="email" 
                                            required 
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="bg-white/5 border-white/10 text-white h-14 md:h-16 rounded-2xl px-6 focus:bg-white/10 transition-all text-base md:text-lg placeholder:text-slate-600 font-medium"
                                            placeholder="Secure Contact Vector"
                                        />
                                    </div>

                                    <Button type="submit" className="w-full bg-white text-slate-900 hover:bg-legacy-gold hover:text-white h-14 md:h-16 rounded-2xl font-black text-xs md:text-sm uppercase tracking-widest mt-4 shadow-2xl transition-all active:scale-95">
                                        {isForgotPassword ? 'Transmit Signal' : isSignUp ? 'Create Node' : 'Decrypt Vault'}
                                    </Button>
                                </form>

                                <div className="mt-10 md:mt-12 text-center pt-6 md:pt-8 border-t border-white/5 space-y-6">
                                    {!isForgotPassword ? (
                                        <>
                                            <button 
                                                onClick={() => setIsSignUp(!isSignUp)}
                                                className="text-[9px] md:text-[10px] text-slate-500 hover:text-legacy-gold font-black uppercase tracking-[0.2em] transition-colors block w-full"
                                            >
                                                {isSignUp ? "Already a Node? Access Vault" : "Initialize New Legacy"}
                                            </button>
                                            {!isSignUp && (
                                                <button 
                                                    onClick={() => setIsForgotPassword(true)}
                                                    className="text-[9px] md:text-[10px] text-slate-600 hover:text-white font-bold uppercase tracking-[0.1em] transition-colors"
                                                >
                                                    Lost Access Key?
                                                </button>
                                            )}
                                        </>
                                    ) : (
                                        <button 
                                            onClick={() => setIsForgotPassword(false)}
                                            className="text-[9px] md:text-[10px] text-slate-500 hover:text-white font-black uppercase tracking-[0.2em] transition-colors"
                                        >
                                            Return to Gate
                                        </button>
                                    )}
                                </div>
                                
                                {isSignUp && !isForgotPassword && (
                                    <p className="mt-6 md:mt-8 text-[8px] md:text-[9px] text-center text-slate-600 leading-relaxed font-bold uppercase tracking-wider">
                                        By initializing, you accept the <span onClick={() => onNavigate?.('TERMS')} className="underline hover:text-white cursor-pointer">Protocol</span> and <span onClick={() => onNavigate?.('PRIVACY')} className="underline hover:text-white cursor-pointer">Manifest</span>.
                                    </p>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LandingPage;
