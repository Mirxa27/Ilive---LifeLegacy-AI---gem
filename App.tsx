
import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { ViewState, UserProfileData } from './types';
import StorageService from './services/storageService';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { AnimatePresence, motion, useScroll, useTransform, useSpring, useMotionValue } from 'framer-motion';
import { 
  Home, User, Book, Plus, Settings, Mic, Video, 
  Image as ImageIcon, Moon, Sun, ShieldAlert, PenTool, Ghost, Map, Hourglass, Sparkles, BookOpen, Menu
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
  
  // Mouse interaction state (using MotionValues for performance)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  const smoothX = useSpring(mouseX, { stiffness: 40, damping: 25 });
  const smoothY = useSpring(mouseY, { stiffness: 40, damping: 25 });

  // Scroll parallax
  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 50, damping: 20 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize to -0.5 to 0.5
      mouseX.set(e.clientX / window.innerWidth - 0.5);
      mouseY.set(e.clientY / window.innerHeight - 0.5);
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

  // Parallax Transforms
  const orbY1 = useTransform(smoothScroll, [0, 1], [0, -300]);
  const orbY2 = useTransform(smoothScroll, [0, 1], [0, -500]);
  const particleY = useTransform(smoothScroll, [0, 1], [0, -800]);

  // Mouse Parallax Transforms
  const moveX1 = useTransform(smoothX, [-0.5, 0.5], [60, -60]);
  const moveY1 = useTransform(smoothY, [-0.5, 0.5], [60, -60]);
  
  const moveX2 = useTransform(smoothX, [-0.5, 0.5], [-40, 40]);
  const moveY2 = useTransform(smoothY, [-0.5, 0.5], [-40, 40]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-background transition-colors duration-1000">
      {/* 1. Deep Background Layer */}
      <motion.div 
        animate={{ backgroundColor: colors[2] }}
        transition={{ duration: 3, ease: "easeInOut" }}
        className="absolute inset-0 opacity-10 dark:opacity-40"
      />

      {/* 2. Top "Aura" Bar / Mesh */}
      <div className="absolute top-0 left-0 right-0 h-[40vh] overflow-hidden pointer-events-none mix-blend-screen dark:mix-blend-normal">
        <motion.div 
          animate={{ background: `linear-gradient(to bottom, ${colors[0]} 0%, transparent 100%)` }}
          transition={{ duration: 2 }}
          className="absolute inset-0 opacity-30 dark:opacity-10 blur-3xl"
        />
      </div>

      {/* 3. Dynamic Floating Orbs */}
      <motion.div style={{ opacity: useTransform(smoothScroll, [0, 0.8], [1, 0.3]) }} className="absolute inset-0 blur-[100px] md:blur-[140px]">
        {/* Primary Orb - Follows mouse slightly, moves up on scroll */}
        <motion.div 
            style={{ 
                y: orbY1,
                x: moveX1,
            }}
            animate={{ 
                backgroundColor: colors[0],
                scale: [1, 1.1, 1],
            }}
            transition={{ 
                backgroundColor: { duration: 2.5 },
                scale: { duration: 12, repeat: Infinity, ease: "easeInOut" }
            }}
            className="absolute top-[-10%] left-[-10%] w-[80vw] h-[80vw] rounded-full mix-blend-multiply dark:mix-blend-screen opacity-50 dark:opacity-20"
        />
        
        {/* Secondary Orb - Counter movement */}
        <motion.div 
            style={{ 
                y: orbY2,
                x: moveX2,
            }}
            animate={{ 
                backgroundColor: colors[1],
                rotate: [0, 90, 180],
            }}
            transition={{ 
                backgroundColor: { duration: 2.5 },
                rotate: { duration: 40, repeat: Infinity, ease: "linear" },
            }}
            className="absolute bottom-[-10%] right-[-20%] w-[70vw] h-[70vw] rounded-full mix-blend-multiply dark:mix-blend-screen opacity-40 dark:opacity-15"
        />
      </motion.div>

      {/* 4. Interactive Particles (Foreground) */}
      <motion.div style={{ y: particleY }} className="absolute inset-0">
          {[...Array(8)].map((_, i) => (
              <motion.div
                  key={i}
                  style={{
                      // Parallax based on mouse position, alternating directions
                      x: useTransform(smoothX, [-0.5, 0.5], [i % 2 === 0 ? -30 * (i+1) : 30 * (i+1), i % 2 === 0 ? 30 * (i+1) : -30 * (i+1)]),
                      y: useTransform(smoothY, [-0.5, 0.5], [i % 2 === 0 ? -15 * (i+1) : 15 * (i+1), i % 2 === 0 ? 15 * (i+1) : -15 * (i+1)]),
                  }}
                  initial={{ 
                      left: `${Math.random() * 100}%`, 
                      top: `${Math.random() * 100}%`,
                      scale: Math.random() * 0.5 + 0.5,
                      opacity: 0
                  }}
                  animate={{ 
                      y: [null, Math.random() * -100], 
                      opacity: [0, 0.3, 0]
                  }}
                  transition={{ 
                      duration: Math.random() * 20 + 20, 
                      repeat: Infinity, 
                      ease: "linear",
                      delay: Math.random() * 10
                  }}
                  className="absolute w-1.5 h-1.5 bg-foreground rounded-full blur-[1px] opacity-20"
              />
          ))}
      </motion.div>

      {/* 5. Texture & Vignette */}
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.01)_60%,rgba(0,0,0,0.05)_100%)] dark:bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.2)_60%,rgba(0,0,0,0.8)_100%)] pointer-events-none" />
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
            
            {/* --- Top Bar --- */}
            <header className="sticky top-0 z-40 w-full bg-background/60 backdrop-blur-xl border-b border-border/10 pt-safe transition-all duration-500">
                <div className="flex items-center justify-between px-6 h-16 max-w-5xl mx-auto">
                    <button onClick={() => setCurrentView(ViewState.HOME)} className="flex items-center gap-2 group focus:outline-none">
                        <Logo size="sm" animated={false} className="group-hover:scale-110 transition-transform" />
                        <span className="font-serif font-bold text-lg hidden md:block tracking-tight text-foreground/90 group-hover:text-foreground">Ilive</span>
                    </button>
                    
                    <div className="flex items-center gap-3">
                        {!isOnline && (
                            <div className="flex items-center gap-1.5 bg-rose-500/10 text-rose-500 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-rose-500/20 animate-pulse">
                                <ShieldAlert className="w-3 h-3" /> <span className="hidden sm:inline">Offline Mode</span>
                            </div>
                        )}
                        <button 
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="p-2.5 rounded-full hover:bg-muted/50 active:scale-95 transition-all text-muted-foreground hover:text-foreground border border-transparent hover:border-border/50"
                            aria-label="Toggle Theme"
                        >
                            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </header>

            {/* --- Main Content Area --- */}
            <main className="flex-1 overflow-hidden relative w-full max-w-5xl mx-auto z-10">
                <Suspense fallback={<div className="flex items-center justify-center h-full"><Loading /></div>}>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentView}
                            initial={{ opacity: 0, y: 10, filter: 'blur(5px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, y: -10, filter: 'blur(5px)' }}
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                            className="h-full overflow-y-auto pb-40 px-4 pt-6 scrollbar-hide overscroll-contain"
                        >
                            {renderContent()}
                        </motion.div>
                    </AnimatePresence>
                </Suspense>
            </main>

            {/* --- Floating Action Button (FAB) Overlay --- */}
            <AnimatePresence>
                {showFab && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-background/80 backdrop-blur-[12px] flex flex-col justify-end pb-32"
                        onClick={() => setShowFab(false)}
                    >
                        <div className="max-w-md w-full mx-auto px-8 flex flex-col items-end gap-3">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-2 w-full text-right border-b border-border/50 pb-2">Creation Suite</p>
                            {[
                                { id: ViewState.LIVE_AVATAR, label: 'Start Interview', sub: 'Real-time conversation', icon: Mic, color: 'bg-rose-500' },
                                { id: ViewState.LIFE_REVIEW, label: 'Write Biography', sub: 'Guided life chapters', icon: BookOpen, color: 'bg-emerald-500' },
                                { id: ViewState.IMAGE_STUDIO, label: 'Create Visuals', sub: 'Generative imagery', icon: ImageIcon, color: 'bg-amber-500' },
                                { id: ViewState.VEO_STUDIO, label: 'Create Video', sub: 'Cinematic memories', icon: Video, color: 'bg-blue-500' },
                                { id: ViewState.MEMORY_CAPSULES, label: 'Seal Capsule', sub: 'Time-locked messages', icon: Hourglass, color: 'bg-purple-500' },
                            ].map((action, i) => (
                                <motion.button
                                    key={action.id}
                                    initial={{ x: 50, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 20 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewChange(action.id as ViewState);
                                    }}
                                    className="flex items-center gap-4 group w-full justify-end"
                                >
                                    <div className="text-right">
                                        <span className="block text-foreground font-bold text-base group-hover:text-primary transition-colors">{action.label}</span>
                                        <span className="block text-muted-foreground text-xs">{action.sub}</span>
                                    </div>
                                    <div className={`w-12 h-12 rounded-[1rem] shadow-lg flex items-center justify-center text-white transition-transform group-hover:scale-110 group-hover:rotate-3 ${action.color}`}>
                                        <action.icon className="w-5 h-5" />
                                    </div>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            
            {/* --- Primary FAB --- */}
            <button 
                onClick={() => setShowFab(!showFab)}
                className={cn(
                    "fixed bottom-28 right-6 md:right-10 z-[60] w-14 h-14 rounded-[1.2rem] bg-primary text-primary-foreground shadow-[0_8px_30px_rgba(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.2)] flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 border border-white/10",
                    showFab ? "rotate-45 bg-destructive text-destructive-foreground shadow-none" : ""
                )}
                aria-label="Create New"
            >
                <Plus className="w-7 h-7" />
            </button>

            {/* --- Floating Bottom Navigation --- */}
            <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm z-40 pb-safe">
                <div className="bg-background/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] rounded-[2rem] p-1.5 flex justify-between items-center ring-1 ring-black/5 dark:ring-white/5">
                    {[
                        { id: ViewState.HOME, label: 'Home', icon: Home },
                        { id: ViewState.DIGITAL_SELF, label: 'Identity', icon: User },
                        { id: ViewState.JOURNAL, label: 'Journal', icon: Book },
                        { id: ViewState.PROFILE, label: 'Settings', icon: Settings },
                    ].map(tab => {
                        const isActive = currentView === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => handleViewChange(tab.id as ViewState)}
                                className="flex-1 flex flex-col items-center justify-center py-3 relative group"
                            >
                                <div className={cn(
                                    "p-2.5 rounded-xl transition-all duration-300 relative z-10", 
                                    isActive ? "bg-primary text-primary-foreground shadow-md translate-y-[-2px]" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                )}>
                                    <tab.icon className="w-5 h-5" />
                                </div>
                                {isActive && <div className="absolute bottom-1 w-1 h-1 bg-primary rounded-full" />}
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
