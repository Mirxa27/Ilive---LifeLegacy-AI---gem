
import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { ViewState, UserProfileData } from './types';
import StorageService from './services/storageService';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { AnimatePresence, motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { 
  Home, User, Book, Plus, Settings, Mic, Video, 
  Image as ImageIcon, Moon, Sun, ShieldAlert, PenTool, Ghost, Map, Hourglass, Sparkles, BookOpen
} from 'lucide-react';
import { cn } from './utils';
import { generateAppLogo } from './services/geminiService';

import Logo from './components/Logo';
import Loading from './components/Loading';
import ErrorBoundary from './components/ErrorBoundary';
import PinLock from './components/PinLock';

// Lazy Components
const LiveAvatar = React.lazy(() => import('./components/LiveAvatar'));
const VeoStudio = React.lazy(() => import('./components/VeoStudio'));
const ImageStudio = React.lazy(() => import('./components/ImageStudio'));
const ChatBot = React.lazy(() => import('./components/ChatBot'));
const TherapyBot = React.lazy(() => import('./components/TherapyBot'));
const UserProfile = React.lazy(() => import('./components/UserProfile'));
const VoiceStudio = React.lazy(() => import('./components/VoiceStudio'));
const Onboarding = React.lazy(() => import('./components/Onboarding'));
const LandingPage = React.lazy(() => import('./components/LandingPage'));
const HomeFeed = React.lazy(() => import('./components/HomeFeed'));
const DigitalSelf = React.lazy(() => import('./components/DigitalSelf'));
const LifeJournal = React.lazy(() => import('./components/LifeJournal'));
const LegalPage = React.lazy(() => import('./components/LegalPage'));
const NotFound = React.lazy(() => import('./components/NotFound'));
const MemoryCapsules = React.lazy(() => import('./components/MemoryCapsules'));
const JournalMaps = React.lazy(() => import('./components/JournalMaps'));
const LegacyExplorer = React.lazy(() => import('./components/LegacyExplorer'));
const LifeReview = React.lazy(() => import('./components/LifeReview'));

const ROUTES = {
    ...ViewState,
    PRIVACY: 'PRIVACY' as any,
    TERMS: 'TERMS' as any,
    NOT_FOUND: 'NOT_FOUND' as any,
};

// --- Emotional Color Palettes ---
const MOOD_PALETTES: Record<string, string[]> = {
  DEFAULT: ['#4f46e5', '#8b5cf6', '#0ea5e9'], // Calm / Discovery (Indigo/Violet/Sky)
  LEGACY: ['#d4af37', '#b4941f', '#000000'], // Gold / Obsidian
  NOSTALGIA: ['#ec4899', '#f43f5e', '#fb7185'], // Pink / Rose (Journal)
  GROWTH: ['#10b981', '#059669', '#34d399'], // Green / Emerald (Onboarding / Self)
  MYSTERY: ['#1e1b4b', '#312e81', '#4338ca'], // Deep Indigo (Shadow Self)
  ACTION: ['#f59e0b', '#d97706', '#fbbf24'], // Amber / Gold (Studios)
};

// --- Ambient Background Component ---
const AnimatedBackground = React.memo(({ currentView }: { currentView: ViewState }) => {
  const { theme } = useTheme();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize mouse position -1 to 1
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const mood = useMemo(() => {
    switch (currentView) {
      case ViewState.LANDING: return 'LEGACY';
      case ViewState.ONBOARDING:
      case ViewState.DIGITAL_SELF: return 'GROWTH';
      case ViewState.JOURNAL:
      case ViewState.MEMORY_CAPSULES: return 'NOSTALGIA';
      case ViewState.ECHO_CHAMBER: return 'MYSTERY';
      case ViewState.IMAGE_STUDIO:
      case ViewState.VEO_STUDIO: return 'ACTION';
      default: return 'DEFAULT';
    }
  }, [currentView]);

  const colors = MOOD_PALETTES[mood] || MOOD_PALETTES.DEFAULT;

  // Scroll parallax effects
  const y1 = useTransform(smoothProgress, [0, 1], [0, -300]);
  const y2 = useTransform(smoothProgress, [0, 1], [0, -500]);
  const scale = useTransform(smoothProgress, [0, 1], [1, 1.3]);
  const opacity = useTransform(smoothProgress, [0, 0.8], [1, 0.3]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-background transition-colors duration-1000">
      {/* 1. Deep Background Layer */}
      <motion.div 
        animate={{ backgroundColor: colors[2] }}
        transition={{ duration: 2 }}
        className="absolute inset-0 opacity-10 dark:opacity-30"
      />

      {/* 2. Top "Aura" Bar / Mesh */}
      <div className="absolute top-0 left-0 right-0 h-[40vh] overflow-hidden pointer-events-none mix-blend-screen dark:mix-blend-normal">
        <motion.div 
          animate={{ background: `linear-gradient(to bottom, ${colors[0]} 0%, transparent 100%)` }}
          transition={{ duration: 1.5 }}
          className="absolute inset-0 opacity-40 dark:opacity-20 blur-3xl"
        />
        {/* Pixel Dither Mesh */}
        <div className="absolute inset-0 opacity-[0.2] dark:opacity-[0.15] mix-blend-overlay"
             style={{ backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)', backgroundSize: '4px 4px', color: colors[1] }}
        />
      </div>

      {/* 3. Dynamic Floating Orbs */}
      <motion.div style={{ opacity }} className="absolute inset-0 blur-[100px] md:blur-[140px]">
        {/* Primary Orb - Follows mouse slightly, moves up on scroll */}
        <motion.div 
            style={{ 
                y: y1,
                scale: scale,
                x: mousePosition.x * 20,
            }}
            animate={{ 
                backgroundColor: colors[0],
                scale: [1, 1.1, 1],
            }}
            transition={{ 
                backgroundColor: { duration: 2 },
                scale: { duration: 10, repeat: Infinity, ease: "easeInOut" }
            }}
            className="absolute top-[-10%] left-[-10%] w-[80vw] h-[80vw] rounded-full mix-blend-multiply dark:mix-blend-screen opacity-60 dark:opacity-30"
        />
        
        {/* Secondary Orb - Counter movement */}
        <motion.div 
            style={{ 
                y: y2,
                x: mousePosition.x * -20,
            }}
            animate={{ 
                backgroundColor: colors[1],
                rotate: [0, 90, 180],
            }}
            transition={{ 
                backgroundColor: { duration: 2 },
                rotate: { duration: 30, repeat: Infinity, ease: "linear" },
            }}
            className="absolute top-[20%] right-[-20%] w-[70vw] h-[70vw] rounded-full mix-blend-multiply dark:mix-blend-screen opacity-50 dark:opacity-20"
        />
      </motion.div>

      {/* 4. Floating Artifacts (Particles) */}
      <div className="absolute inset-0 opacity-20 dark:opacity-30">
          {[...Array(8)].map((_, i) => (
              <motion.div
                  key={i}
                  initial={{ 
                      x: Math.random() * 100 + "vw", 
                      y: Math.random() * 100 + "vh", 
                      scale: Math.random() * 0.5 + 0.5,
                      opacity: 0
                  }}
                  animate={{ 
                      y: [null, Math.random() * -100 + "vh"], 
                      opacity: [0, 0.4, 0]
                  }}
                  transition={{ 
                      duration: Math.random() * 40 + 20, 
                      repeat: Infinity, 
                      ease: "linear",
                      delay: Math.random() * 20
                  }}
                  className="absolute w-2 h-2 bg-foreground rounded-full blur-[2px]"
              />
          ))}
      </div>

      {/* 5. Texture & Vignette */}
      <div className="absolute inset-0 opacity-[0.04] dark:opacity-[0.06] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.01)_60%,rgba(0,0,0,0.05)_100%)] dark:bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.2)_60%,rgba(0,0,0,0.8)_100%)]" />
    </div>
  );
});

// --- App Shell ---
const AppShell = () => {
    const { theme, setTheme } = useTheme();
    const [currentView, setCurrentView] = useState<ViewState>(ViewState.LANDING);
    const [userProfile, setUserProfile] = useState<UserProfileData>({
        name: 'Legacy User',
        bio: 'Preserving my story.',
        email: ''
    });
    const [isLocked, setIsLocked] = useState(false);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [showFab, setShowFab] = useState(false);

    // AI Logo Generation Trigger
    useEffect(() => {
        const initializeIdentity = async () => {
            const existingLogo = StorageService.AppIdentity.getLogo();
            if (!existingLogo && navigator.onLine) {
                try {
                    const logo = await generateAppLogo();
                    StorageService.AppIdentity.saveLogo(logo);
                    window.dispatchEvent(new Event('storage')); 
                } catch (e) {
                    console.warn("AI Logo generation failed, falling back to SVG.", e);
                }
            }
        };
        initializeIdentity();
    }, []);

    // Initial Auth & Event Listeners
    useEffect(() => {
        const check = () => {
            if (!StorageService.Auth.isAuthenticated()) {
                setCurrentView(ViewState.LANDING);
                return;
            }
            const profile = StorageService.Profile.getProfile();
            setUserProfile(profile);
            if (profile.security?.enabled && profile.security.pin) setIsLocked(true);
            
            if (!StorageService.AppState.isOnboarded()) {
                setCurrentView(ViewState.ONBOARDING);
            } else if (currentView === ViewState.LANDING) {
                setCurrentView(ViewState.HOME);
            }
        };
        check();
        
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        const handleStorageQuota = () => {
             if (typeof window.Toastify !== 'undefined') {
                window.Toastify({ 
                    text: "Storage Warning: Device space is full. Please export your legacy.", 
                    style: { background: "#ef4444" },
                    duration: 5000 
                }).showToast();
             }
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        window.addEventListener('storage-quota-exceeded', handleStorageQuota);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('storage-quota-exceeded', handleStorageQuota);
        };
    }, []);

    const handleLoginSuccess = () => {
        const profile = StorageService.Profile.getProfile();
        setUserProfile(profile);
        if (!StorageService.AppState.isOnboarded()) {
            setCurrentView(ViewState.ONBOARDING);
        } else {
            setCurrentView(ViewState.HOME);
        }
    };

    const handleViewChange = (view: ViewState) => {
        if (view === ViewState.HOME || view === ViewState.PROFILE) {
             const profile = StorageService.Profile.getProfile();
             setUserProfile(profile);
        }
        setCurrentView(view);
        setShowFab(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const renderContent = () => {
        const props = { userProfile, onNavigate: handleViewChange };
        
        switch (currentView) {
            case ViewState.HOME:
                return <HomeFeed key="home" {...props} />;
            case ViewState.DIGITAL_SELF:
                return <DigitalSelf key="digital" {...props} onSave={(p) => { StorageService.Profile.saveProfile(p); setUserProfile(p); }} />;
            case ViewState.JOURNAL:
                return <LifeJournal key="journal" />;
            case ViewState.PROFILE:
                return <UserProfile key="profile" profile={userProfile} onSave={(p) => { StorageService.Profile.saveProfile(p); setUserProfile(p); }} />;
            case ViewState.LIVE_AVATAR:
                return <LiveAvatar key="live" {...props} />;
            case ViewState.CHAT_BOT:
                return <ChatBot key="chat" {...props} />;
            case ViewState.ECHO_CHAMBER:
                return <ChatBot key="echo" {...props} isEchoChamber={true} />;
            case ViewState.VEO_STUDIO:
                return <VeoStudio key="veo" />;
            case ViewState.IMAGE_STUDIO:
                return <ImageStudio key="image" />;
            case ViewState.VOICE_STUDIO:
                return <VoiceStudio key="voice" {...props} onSave={(p) => { StorageService.Profile.saveProfile(p); setUserProfile(p); }} />;
            case ViewState.THERAPY_BOT:
                return <TherapyBot key="therapy" {...props} />;
            case ViewState.MEMORY_CAPSULES:
                return <MemoryCapsules key="capsules" />;
            case ViewState.JOURNAL_MAPS:
                return <JournalMaps key="maps" />;
            case ViewState.LEGACY_EXPLORER:
                return <LegacyExplorer key="explorer" onBack={() => setCurrentView(ViewState.HOME)} />;
            case ViewState.LIFE_REVIEW:
                return <LifeReview key="review" onBack={() => setCurrentView(ViewState.HOME)} />;
            default:
                return null;
        }
    };

    if (currentView === ROUTES.NOT_FOUND) {
        return <Suspense fallback={<Loading />}><NotFound onReturn={() => setCurrentView(ViewState.HOME)} /></Suspense>;
    }

    if (currentView === ROUTES.PRIVACY) {
        return <Suspense fallback={<Loading />}><LegalPage type="privacy" onBack={() => setCurrentView(ViewState.LANDING)} /></Suspense>;
    }

    if (currentView === ROUTES.TERMS) {
        return <Suspense fallback={<Loading />}><LegalPage type="terms" onBack={() => setCurrentView(ViewState.LANDING)} /></Suspense>;
    }

    if (currentView === ViewState.LANDING) {
        return <LandingPage onLoginSuccess={handleLoginSuccess} onNavigate={(view: any) => setCurrentView(view)} />;
    }

    if (isLocked) {
        return (
            <PinLock 
                mode="unlock" 
                correctPin={userProfile.security?.pin} 
                onSuccess={() => setIsLocked(false)} 
            />
        );
    }

    if (currentView === ViewState.ONBOARDING) {
        return <Suspense fallback={<Loading />}><Onboarding onComplete={(view) => setCurrentView(view || ViewState.HOME)} /></Suspense>;
    }

    return (
        <div className="flex flex-col h-[100dvh] text-foreground overflow-hidden relative selection:bg-legacy-gold/30 selection:text-legacy-gold">
            <AnimatedBackground currentView={currentView} />
            
            <header className="sticky top-0 z-40 w-full bg-background/60 backdrop-blur-xl border-b border-border/10 pt-safe transition-all duration-500">
                <div className="flex items-center justify-between px-6 h-16">
                    <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setCurrentView(ViewState.HOME)}>
                        <Logo size="sm" animated={false} className="group-hover:scale-110 transition-transform" />
                    </div>
                    
                    <div className="flex items-center gap-2">
                        {!isOnline && (
                            <div className="flex items-center gap-1.5 bg-rose-500/10 text-rose-500 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-rose-500/20 animate-pulse">
                                <ShieldAlert className="w-3 h-3" /> Offline
                            </div>
                        )}
                        <button 
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="p-3 rounded-full hover:bg-muted active:scale-95 transition-all text-muted-foreground hover:text-foreground"
                        >
                            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1 overflow-hidden relative w-full max-w-5xl mx-auto z-10">
                <Suspense fallback={<div className="flex items-center justify-center h-full"><Loading /></div>}>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentView}
                            initial={{ opacity: 0, y: 10, filter: 'blur(5px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, y: -10, filter: 'blur(5px)' }}
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                            className="h-full overflow-y-auto pb-40 px-4 pt-4 scrollbar-hide"
                        >
                            {renderContent()}
                        </motion.div>
                    </AnimatePresence>
                </Suspense>
            </main>

            {/* Floating Action Button (FAB) */}
            <AnimatePresence>
                {showFab && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-background/90 backdrop-blur-md"
                        onClick={() => setShowFab(false)}
                    >
                        <div className="absolute bottom-32 right-8 flex flex-col items-end gap-4">
                            {[
                                { id: ViewState.LIVE_AVATAR, label: 'Interview', icon: Mic, color: 'bg-rose-500' },
                                { id: ViewState.LIFE_REVIEW, label: 'Biography', icon: BookOpen, color: 'bg-emerald-500' },
                                { id: ViewState.IMAGE_STUDIO, label: 'Visuals', icon: ImageIcon, color: 'bg-amber-500' },
                                { id: ViewState.VEO_STUDIO, label: 'Cinema', icon: Video, color: 'bg-blue-500' },
                                { id: ViewState.LEGACY_EXPLORER, label: 'Starfield', icon: Sparkles, color: 'bg-indigo-500' },
                                { id: ViewState.MEMORY_CAPSULES, label: 'Time Vault', icon: Hourglass, color: 'bg-purple-500' },
                                { id: ViewState.JOURNAL_MAPS, label: 'Life Map', icon: Map, color: 'bg-emerald-500' },
                                { id: ViewState.ECHO_CHAMBER, label: 'Shadow Self', icon: Ghost, color: 'bg-slate-900 border border-white/20 dark:bg-white dark:text-slate-900' },
                                { id: ViewState.JOURNAL, label: 'Log Entry', icon: PenTool, color: 'bg-slate-900 border border-white/20 dark:bg-white dark:text-slate-900' },
                            ].map((action, i) => (
                                <motion.button
                                    key={action.id}
                                    initial={{ x: 50, opacity: 0, scale: 0.5 }}
                                    animate={{ x: 0, opacity: 1, scale: 1 }}
                                    transition={{ delay: i * 0.03, type: "spring", stiffness: 300, damping: 20 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewChange(action.id as ViewState);
                                    }}
                                    className="flex items-center gap-4 group"
                                >
                                    <span className="text-foreground font-bold text-sm tracking-widest uppercase opacity-0 group-hover:opacity-100 transition-opacity translate-x-4 group-hover:translate-x-0">{action.label}</span>
                                    <div className={`w-14 h-14 rounded-[1.2rem] shadow-2xl flex items-center justify-center text-white transition-transform group-hover:scale-110 group-hover:rotate-3 ${action.color}`}>
                                        <action.icon className="w-6 h-6" />
                                    </div>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            
            <button 
                onClick={() => setShowFab(!showFab)}
                className={cn(
                    "fixed bottom-28 right-6 z-50 w-16 h-16 rounded-[1.5rem] bg-primary text-primary-foreground shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-90",
                    showFab ? "rotate-45 bg-destructive text-white" : ""
                )}
            >
                <Plus className="w-8 h-8" />
            </button>

            {/* Floating Command Navigation */}
            <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-40">
                <div className="bg-slate-900/80 dark:bg-white/10 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-2 shadow-2xl flex justify-between items-center">
                    {[
                        { id: ViewState.HOME, label: 'Home', icon: Home },
                        { id: ViewState.DIGITAL_SELF, label: 'Soul', icon: User },
                        { id: ViewState.JOURNAL, label: 'Memories', icon: Book },
                        { id: ViewState.PROFILE, label: 'Vault', icon: Settings },
                    ].map(tab => {
                        const isActive = currentView === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => handleViewChange(tab.id as ViewState)}
                                className="flex-1 flex flex-col items-center justify-center py-2 relative group"
                            >
                                <div className={cn(
                                    "p-3 rounded-2xl transition-all duration-300 relative z-10", 
                                    isActive ? "bg-white text-slate-900 dark:bg-slate-900 dark:text-white shadow-lg scale-110" : "text-slate-400 hover:text-white"
                                )}>
                                    <tab.icon className={cn("w-5 h-5", isActive && "fill-current")} />
                                </div>
                                {isActive && <motion.div layoutId="active-glow" className="absolute inset-0 bg-white/20 blur-xl rounded-full" />}
                            </button>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
};

const App = () => (
    <ErrorBoundary>
        <ThemeProvider>
            <AppShell />
        </ThemeProvider>
    </ErrorBoundary>
);

export default App;
