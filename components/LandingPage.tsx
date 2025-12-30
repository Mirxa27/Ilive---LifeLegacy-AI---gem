
import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Mic, Video, Hourglass, Shield, Globe, ChevronDown, Sparkles, Lock, Zap, BrainCircuit, Heart, Play, ShieldCheck, Database, Camera, MessageSquare, History } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion';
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

    // Scroll & Motion
    const { scrollY } = useScroll();
    const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);
    const heroScale = useTransform(scrollY, [0, 500], [1, 0.95]);
    const navBackground = useTransform(scrollY, [0, 100], ["rgba(2, 6, 23, 0)", "rgba(2, 6, 23, 0.95)"]);
    const navBorder = useTransform(scrollY, [0, 100], ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.1)"]);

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
                        color: 0x050816,
                        shininess: 25.00,
                        waveHeight: 15.00,
                        waveSpeed: 0.4,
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

    const fadeInUp = {
        hidden: { opacity: 0, y: 40 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }
    };

    return (
        <div className="min-h-screen bg-[#020617] font-sans text-white overflow-x-hidden selection:bg-legacy-gold/30 selection:text-legacy-gold">
            
            {/* Navigation Overlay */}
            <motion.nav 
                style={{ backgroundColor: navBackground, borderColor: navBorder }}
                className="fixed top-0 left-0 right-0 z-[100] px-8 py-5 flex justify-between items-center backdrop-blur-md transition-colors border-b"
            >
                <div className="flex items-center gap-2">
                    <Logo size="sm" animated={true} variant="default" className="text-white" />
                </div>
                <div className="flex items-center gap-8">
                    <button 
                        onClick={() => { setShowAuth(true); setIsSignUp(false); }} 
                        className="text-[10px] font-bold tracking-[0.3em] uppercase text-slate-400 hover:text-white transition-colors"
                    >
                        Access Vault
                    </button>
                    <button 
                        onClick={() => { setShowAuth(true); setIsSignUp(true); }} 
                        className="group relative bg-white text-slate-950 px-8 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] transition-all hover:bg-legacy-gold hover:text-white"
                    >
                        <span className="relative z-10">Initialize Legacy</span>
                        <div className="absolute inset-0 rounded-full bg-white group-hover:blur-md transition-all opacity-0 group-hover:opacity-40"></div>
                    </button>
                </div>
            </motion.nav>

            {/* --- HERO SECTION --- */}
            <section className="relative h-screen flex flex-col items-center justify-center text-center px-4 overflow-hidden">
                <div ref={vantaRef} className="absolute inset-0 z-0 opacity-100"></div>
                
                {/* Visual Voids/Gradients */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent z-[1] pointer-events-none"></div>
                <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-[#020617] to-transparent z-[1] pointer-events-none"></div>
                
                <motion.div 
                    style={{ opacity: heroOpacity, scale: heroScale }}
                    className="relative z-10 max-w-6xl mx-auto flex flex-col items-center"
                >
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1 }}
                        className="mb-10 px-4 py-2 bg-white/5 border border-white/10 rounded-full backdrop-blur-md"
                    >
                        <span className="text-[10px] uppercase font-bold tracking-[0.4em] text-legacy-gold flex items-center gap-2">
                            <Sparkles className="w-3 h-3" /> Encrypted Legacy OS
                        </span>
                    </motion.div>

                    <motion.h1 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                        className="text-7xl md:text-[10rem] font-bold font-serif mb-8 leading-[0.8] tracking-tighter"
                    >
                        <span className="block text-white">Design Your</span>
                        <span className="block text-transparent bg-clip-text bg-gradient-to-b from-legacy-gold via-[#F9F1D8] to-legacy-gold">Eternity.</span>
                    </motion.h1>
                    
                    <motion.p 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6, duration: 1.5 }}
                        className="text-lg md:text-2xl text-slate-400 mb-16 max-w-2xl mx-auto font-light leading-relaxed px-6"
                    >
                        The world’s first operating system for your digital legacy. Preserve your consciousness, voice, and memories in a private on-device vault.
                    </motion.p>

                    <motion.div 
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 1 }}
                        className="flex flex-col sm:flex-row gap-6 w-full max-w-lg"
                    >
                        <Button 
                            onClick={() => { setShowAuth(true); setIsSignUp(true); }}
                            className="w-full bg-white text-slate-950 hover:bg-legacy-gold hover:text-white font-bold h-16 rounded-2xl text-lg shadow-[0_0_50px_rgba(255,255,255,0.1)] transition-all hover:scale-[1.02] active:scale-95 group"
                        >
                            Begin the Journey <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </motion.div>
                </motion.div>

                {/* Subtle Scroll Indicator */}
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    transition={{ delay: 2.5, duration: 2 }}
                    className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-500 text-[9px] uppercase tracking-[0.5em]"
                >
                    <span>Scroll</span>
                    <div className="w-px h-12 bg-gradient-to-b from-legacy-gold to-transparent"></div>
                </motion.div>
            </section>

            {/* --- TECHNOLOGY SHOWCASE --- */}
            <section className="relative z-10 py-40 px-6 bg-[#020617]">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-32 items-center">
                        <motion.div 
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, margin: "-100px" }}
                            variants={fadeInUp}
                        >
                            <h2 className="text-5xl md:text-7xl font-serif font-bold mb-10 leading-tight">
                                Transcending the <br/>
                                <span className="text-slate-600">Digital Archive.</span>
                            </h2>
                            <p className="text-xl text-slate-400 mb-12 leading-relaxed font-light">
                                Your life isn't just data—it's energy. Ilive uses multimodal neural networks to weave your disparate digital footprints into a coherent, interactive consciousness.
                            </p>
                            
                            <div className="space-y-8">
                                {[
                                    { icon: ShieldCheck, title: "100% On-Device Isolation", desc: "Your soul never leaves your hardware. Local-first encryption." },
                                    { icon: Database, title: "Multimodal Memory Sync", desc: "Unifies photos, voice, and text into a singular persona." }
                                ].map((item, i) => (
                                    <div key={i} className="flex gap-6 group">
                                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 text-legacy-gold group-hover:bg-legacy-gold group-hover:text-white transition-all">
                                            <item.icon className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-lg mb-1">{item.title}</h4>
                                            <p className="text-sm text-slate-500">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative">
                            {/* Decorative Blur Background */}
                            <div className="absolute inset-0 bg-legacy-gold/5 blur-[120px] rounded-full"></div>
                            
                            {[
                                { icon: BrainCircuit, title: "Neural Synthesis", desc: "Maps your cognitive logic patterns through deep interaction." },
                                { icon: Mic, title: "Voice DNA", desc: "Perfectly captures the unique timbre and emotion of your speech." },
                                { icon: Video, title: "Temporal Archiving", desc: "Bring frozen moments to life with cinematic motion generation." },
                                { icon: History, title: "Ancestral Continuity", desc: "A bridge across generations, accessible in perpetuity." }
                            ].map((item, i) => (
                                <motion.div 
                                    key={i}
                                    initial={{ opacity: 0, y: 30 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.1 }}
                                    className="relative z-10 p-8 rounded-[2.5rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl hover:bg-white/[0.05] transition-all group"
                                >
                                    <div className="w-14 h-14 rounded-2xl bg-legacy-gold/10 flex items-center justify-center text-legacy-gold mb-6 group-hover:scale-110 transition-transform">
                                        <item.icon className="w-7 h-7" />
                                    </div>
                                    <h3 className="font-bold text-xl mb-3 group-hover:text-legacy-gold transition-colors">{item.title}</h3>
                                    <p className="text-sm text-slate-500 leading-relaxed">{item.desc}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* --- IMMORTAL SHOWCASE --- */}
            <section className="py-40 relative overflow-hidden">
                <div className="absolute inset-0 bg-[#050816] skew-y-3 origin-right scale-110"></div>
                
                <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
                    <motion.div
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true }}
                        variants={fadeInUp}
                        className="max-w-3xl mx-auto"
                    >
                        <h2 className="text-5xl md:text-8xl font-serif font-bold mb-8 leading-[0.9]">Beyond Storage.<br/><span className="text-legacy-gold">Resonance.</span></h2>
                        <p className="text-xl text-slate-400 mb-16 font-light">Experience your digital legacy through advanced simulation. Every interaction is a step toward immortality.</p>
                        
                        <div className="relative aspect-video rounded-[3rem] overflow-hidden border border-white/10 group cursor-pointer shadow-2xl">
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent opacity-60"></div>
                            <img 
                                src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=2000" 
                                className="w-full h-full object-cover grayscale opacity-40 group-hover:scale-110 group-hover:grayscale-0 transition-all duration-1000" 
                                alt="Abstract interface"
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Play className="w-8 h-8 fill-white" />
                                </div>
                            </div>
                            <div className="absolute bottom-10 left-10 text-left">
                                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-legacy-gold mb-2">Simulated Encounter</p>
                                <h4 className="text-2xl font-serif font-bold">The Digital Twin Protocol</h4>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* --- FOOTER --- */}
            <footer className="relative z-10 py-24 border-t border-white/5 bg-[#020617] px-6">
                <div className="max-w-7xl mx-auto flex flex-col items-center">
                    <Logo size="md" animated={true} variant="icon" className="mb-10 scale-125" />
                    <h3 className="text-4xl font-serif font-bold mb-12">Designed for the Infinite.</h3>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-center mb-20 opacity-40">
                        {['Privacy', 'Security', 'Redundancy', 'Evolution'].map(t => (
                            <span key={t} className="text-[10px] uppercase font-bold tracking-[0.4em]">{t}</span>
                        ))}
                    </div>
                    
                    <p className="text-slate-600 text-[10px] uppercase font-bold tracking-[0.2em]">
                        &copy; {new Date().getFullYear()} Ilive. All rights reserved.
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
                            className="absolute inset-0 bg-slate-950/80 backdrop-blur-2xl" 
                            onClick={() => setShowAuth(false)}
                        ></motion.div>
                        
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-[#0f172a] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)] w-full max-w-lg relative z-10 rounded-[3rem] overflow-hidden"
                        >
                            <div className="h-2 bg-gradient-to-r from-legacy-gold via-white to-legacy-gold"></div>
                            
                            <div className="p-12">
                                <button onClick={() => setShowAuth(false)} className="absolute top-8 right-8 p-2 text-slate-500 hover:text-white transition-colors">
                                    <X className="w-6 h-6" />
                                </button>
                                
                                <div className="text-center mb-12">
                                    <div className="w-20 h-20 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-8 shadow-xl">
                                        {isSignUp ? <Lock className="w-8 h-8 text-legacy-gold" /> : <Shield className="w-8 h-8 text-legacy-gold" />}
                                    </div>
                                    <h2 className="text-4xl font-bold font-serif text-white mb-3">
                                        {isSignUp ? 'Initialize' : 'Access Vault'}
                                    </h2>
                                    <p className="text-slate-400 font-light text-sm max-w-xs mx-auto">
                                        {isSignUp ? 'Setup your secure digital soul vault and begin your legacy.' : 'Enter your credentials to unlock your archived consciousness.'}
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    {isSignUp && (
                                        <div className="relative">
                                            <Input 
                                                type="text" 
                                                required 
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                className="bg-white/5 border-white/10 text-white h-16 rounded-2xl px-6 focus:bg-white/10 transition-all text-lg placeholder:text-slate-600"
                                                placeholder="Preferred Identity"
                                            />
                                        </div>
                                    )}
                                    <div className="relative">
                                        <Input 
                                            type="email" 
                                            required 
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="bg-white/5 border-white/10 text-white h-16 rounded-2xl px-6 focus:bg-white/10 transition-all text-lg placeholder:text-slate-600"
                                            placeholder="Secure Email"
                                        />
                                    </div>

                                    <Button type="submit" className="w-full bg-white text-slate-900 hover:bg-legacy-gold hover:text-white h-16 rounded-2xl font-bold text-lg mt-6 shadow-2xl transition-all active:scale-95">
                                        {isSignUp ? 'Sync My Soul' : 'Unlock Archive'}
                                    </Button>
                                </form>

                                <div className="mt-10 text-center pt-8 border-t border-white/5">
                                    <button 
                                        onClick={() => setIsSignUp(!isSignUp)}
                                        className="text-xs text-slate-500 hover:text-legacy-gold font-bold uppercase tracking-[0.3em] transition-colors"
                                    >
                                        {isSignUp ? "Already archived? Login" : "New to Ilive? Get Started"}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

const X = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

export default LandingPage;
