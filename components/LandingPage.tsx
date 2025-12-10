import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Mic, Video, Hourglass, Shield, Sparkles as SparkleIcon, Play, Feather, AlertCircle, Loader } from 'lucide-react';
import Logo from './Logo';
import authService from '../services/authService';
import databaseService from '../services/databaseService';
import { validateData, LoginSchema, SignupSchema, ValidationError } from '../services/validationService';

interface LandingPageProps {
    onLoginSuccess: () => void;
}

// Declare Vanta on window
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
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Vanta Ref
    const vantaRef = useRef<HTMLDivElement>(null);
    const [vantaEffect, setVantaEffect] = useState<any>(null);

    useEffect(() => {
        // Function to initialize Vanta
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
                        // Updated to requested blue color
                        color: 0x0055ff, 
                        shininess: 35.00,
                        waveHeight: 15.00,
                        waveSpeed: 0.75,
                        zoom: 0.65
                    });
                    setVantaEffect(effect);
                } catch (e) {
                    console.error("Vanta initialization failed", e);
                }
            }
        };

        // Check if VANTA is available immediately, otherwise poll for it (handling async script load)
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            if (isSignUp) {
                // Validate signup data
                const validationData = validateData(SignupSchema, {
                    email,
                    password,
                    confirmPassword,
                });

                // Create account
                const session = await authService.signup(email, password);

                // Initialize user profile
                await databaseService.initializeUserProfile(
                    session.user.id,
                    email
                );

                // Update profile with name if provided
                if (name) {
                    await databaseService.upsertProfile(session.user.id, {
                        name,
                        email,
                        bio: 'Preserving my story for the future.',
                    });
                }

                onLoginSuccess();
            } else {
                // Validate login data
                const validationData = validateData(LoginSchema, {
                    email,
                    password,
                });

                await authService.login(email, password);
                onLoginSuccess();
            }
        } catch (err) {
            if (err instanceof ValidationError) {
                const firstError = Object.values(err.errors)[0];
                setError(firstError || 'Validation failed');
            } else if (err instanceof Error) {
                setError(err.message);
            } else {
                setError(isSignUp ? 'Failed to create account' : 'Failed to sign in');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-legacy-dark flex flex-col font-sans relative text-white overflow-hidden selection:bg-legacy-gold/30 selection:text-white">
            
            {/* Vanta Background Container */}
            <div ref={vantaRef} id="vanta-bg" className="absolute inset-0 z-0 opacity-60 pointer-events-none"></div>
            
            {/* Gradient Overlay for Readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-legacy-dark/40 to-legacy-dark z-0 pointer-events-none"></div>

            {/* Header */}
            <header className="px-6 py-8 flex justify-between items-center max-w-7xl mx-auto w-full relative z-20 animate-slide-up">
                <div className="flex items-center gap-3">
                    <Logo size="sm" animated={false} className="text-white" />
                    <span className="font-bold text-2xl text-white font-serif tracking-wide drop-shadow-md">Ilive</span>
                </div>
                <button 
                    onClick={() => { setShowAuth(true); setIsSignUp(false); }}
                    className="text-legacy-gold font-medium hover:text-white transition-all bg-white/5 px-6 py-2.5 rounded-full hover:bg-white/10 backdrop-blur-md border border-white/10 hover:border-legacy-gold/50 shadow-lg"
                >
                    Sign In
                </button>
            </header>

            {/* Hero Section */}
            <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12 md:py-20 relative z-10">
                
                <div className="relative max-w-5xl mx-auto z-10">
                    <div className="mb-10 transform hover:scale-105 transition-transform duration-700 cursor-pointer inline-block drop-shadow-[0_0_30px_rgba(212,175,55,0.3)]">
                        <Logo size="xl" animated={true} />
                    </div>

                    <h1 className="text-5xl md:text-8xl font-bold text-white tracking-tight mb-8 font-serif leading-tight drop-shadow-xl">
                        Your Story, <br/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-legacy-gold via-amber-200 to-legacy-gold animate-shimmer bg-[length:200%_auto]">Immortalized.</span>
                    </h1>
                    
                    <p className="text-xl md:text-2xl text-slate-200 mb-12 max-w-3xl mx-auto leading-relaxed font-light font-serif italic opacity-90 drop-shadow-md">
                        "The only true immortality is the legacy we leave behind." <br/>
                        <span className="text-base font-sans font-normal not-italic text-slate-300 mt-3 block">
                            Preserve your voice, wisdom, and memories with the world's most advanced AI archivist.
                        </span>
                    </p>

                    <button 
                        onClick={() => { setShowAuth(true); setIsSignUp(true); }}
                        className="group relative bg-gradient-to-r from-legacy-gold to-amber-600 text-white px-14 py-6 rounded-full text-lg font-bold shadow-[0_0_40px_-10px_rgba(212,175,55,0.6)] hover:shadow-[0_0_60px_-5px_rgba(212,175,55,0.8)] transition-all hover:-translate-y-1 overflow-hidden border border-white/20"
                    >
                        <span className="relative z-10 flex items-center gap-3">
                            Begin Your Legacy <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </span>
                        {/* Shine Effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out"></div>
                    </button>
                </div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 max-w-6xl mx-auto w-full px-4 relative z-20">
                    <FeatureCard 
                        icon={Mic}
                        title="Live Interviews"
                        desc="Your AI biographer interviews you in real-time to capture your life chapters and wisdom."
                        delay={0}
                    />
                    <FeatureCard 
                        icon={Video}
                        title="Motion Legacy"
                        desc="Transform static photos into cinematic video memories using advanced generative AI."
                        delay={100}
                    />
                    <FeatureCard 
                        icon={Hourglass}
                        title="Time Capsules"
                        desc="Lock meaningful messages and secrets to be revealed only when the time is right."
                        delay={200}
                    />
                </div>
            </main>

            {/* Footer */}
            <footer className="py-10 text-center text-slate-400 text-sm relative z-10 font-serif">
                <p>&copy; {new Date().getFullYear()} Ilive AI. Est. 2025.</p>
            </footer>

            {/* Auth Modal */}
            {showAuth && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 text-slate-800 animate-fade-in">
                    <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setShowAuth(false)}></div>
                    <div className="bg-legacy-paper rounded-3xl shadow-2xl w-full max-w-md p-10 relative z-10 border border-white/50">
                        <div className="text-center mb-8">
                            <Logo size="sm" animated={false} className="mb-4 text-slate-900" />
                            <h2 className="text-3xl font-bold text-slate-900 font-serif">{isSignUp ? 'Create Legacy' : 'Welcome Back'}</h2>
                            <p className="text-slate-500 mt-2 font-serif italic">
                                {isSignUp ? 'Begin your journey to digital immortality.' : 'Continue writing your story.'}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {error && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-3 items-start">
                                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                                    <p className="text-sm text-red-700">{error}</p>
                                </div>
                            )}

                            {isSignUp && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Full Name</label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-legacy-gold/50 focus:border-legacy-gold transition-all"
                                        placeholder="e.g. John Doe"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={isLoading}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-legacy-gold/50 focus:border-legacy-gold transition-all disabled:opacity-50"
                                    placeholder="e.g. john@example.com"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Password</label>
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={isLoading}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-legacy-gold/50 focus:border-legacy-gold transition-all disabled:opacity-50"
                                    placeholder="••••••••"
                                />
                            </div>

                            {isSignUp && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5">Confirm Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        disabled={isLoading}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-legacy-gold/50 focus:border-legacy-gold transition-all disabled:opacity-50"
                                        placeholder="••••••••"
                                    />
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-600 text-white font-bold py-4 rounded-xl shadow-xl hover:shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader className="w-4 h-4 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        {isSignUp ? 'Start Free' : 'Access Vault'}
                                        <ArrowRight className="w-4 h-4 text-legacy-gold" />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-8 text-center">
                            <button 
                                onClick={() => setIsSignUp(!isSignUp)}
                                className="text-sm text-slate-500 hover:text-legacy-gold font-medium transition-colors font-serif italic"
                            >
                                {isSignUp ? "Already have a vault? Sign In" : "New to Ilive? Create Account"}
                            </button>
                        </div>
                        
                        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-center gap-2 text-[10px] text-slate-400 uppercase tracking-widest">
                            <Shield className="w-3 h-3" />
                            <span>Encrypted & Private Storage</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const FeatureCard = ({ icon: Icon, title, desc, delay }: { icon: any, title: string, desc: string, delay: number }) => (
    <div 
        className="bg-white/5 backdrop-blur-md p-8 rounded-2xl border border-white/10 shadow-2xl hover:bg-white/10 transition-all text-left group hover:-translate-y-2 duration-500"
        style={{ animationDelay: `${delay}ms` }}
    >
        <div className="w-14 h-14 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl flex items-center justify-center mb-6 text-legacy-gold group-hover:scale-110 transition-transform border border-white/10 shadow-inner">
            <Icon className="w-7 h-7" />
        </div>
        <h3 className="font-bold text-xl text-white mb-3 font-serif">{title}</h3>
        <p className="text-slate-300 leading-relaxed font-light">{desc}</p>
    </div>
);

export default LandingPage;