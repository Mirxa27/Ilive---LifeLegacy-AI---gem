
import React, { useState, useEffect, Suspense } from 'react';
import { ViewState, UserProfileData } from './types';
import StorageService from './services/storageService';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  Home, User, Book, Menu, X, Plus, Settings, Mic, Video, 
  Image as ImageIcon, MessageSquare, LogOut, HeartHandshake,
  WifiOff, Moon, Sun, Monitor, PenTool
} from 'lucide-react';
import { cn } from './utils';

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
        // Refresh profile on navigation to ensure consistency
        if (view === ViewState.HOME || view === ViewState.PROFILE) {
             const profile = StorageService.Profile.getProfile();
             setUserProfile(profile);
        }
        setCurrentView(view);
        setShowFab(false);
    };

    // --- Main Renders ---

    if (currentView === ViewState.LANDING) {
        return <LandingPage onLoginSuccess={handleLoginSuccess} />;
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

    // --- App Layout ---
    return (
        <div className="flex flex-col h-[100dvh] bg-background text-foreground overflow-hidden transition-colors duration-300">
            
            {/* Top Bar (Mobile Safe Area) */}
            <header className="sticky top-0 z-40 w-full bg-background/80 backdrop-blur-md border-b border-border pt-safe">
                <div className="flex items-center justify-between px-4 h-14">
                    <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView(ViewState.HOME)}>
                        <Logo size="sm" animated={false} />
                        <span className="font-serif font-bold text-lg tracking-tight">Ilive</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        {!isOnline && (
                            <div className="flex items-center gap-1.5 bg-red-50 text-red-600 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                <WifiOff className="w-3 h-3" /> Offline
                            </div>
                        )}
                        <button 
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="p-2 rounded-full hover:bg-muted active:scale-95 transition-all text-muted-foreground hover:text-foreground"
                        >
                            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 overflow-hidden relative w-full max-w-5xl mx-auto">
                <AnimatePresence mode="wait">
                    <Suspense fallback={<div className="flex items-center justify-center h-full"><Loading /></div>}>
                        {currentView === ViewState.HOME && (
                            <HomeFeed key="home" userProfile={userProfile} onNavigate={handleViewChange} />
                        )}
                        {currentView === ViewState.DIGITAL_SELF && (
                            <DigitalSelf key="digital" userProfile={userProfile} onNavigate={handleViewChange} onSave={(p) => { StorageService.Profile.saveProfile(p); setUserProfile(p); }} />
                        )}
                        {currentView === ViewState.JOURNAL && (
                            <LifeJournal key="journal" />
                        )}
                        {currentView === ViewState.PROFILE && (
                            <UserProfile key="profile" profile={userProfile} onSave={(p) => { StorageService.Profile.saveProfile(p); setUserProfile(p); }} />
                        )}
                        
                        {/* Tools */}
                        {[
                            { view: ViewState.LIVE_AVATAR, comp: LiveAvatar, props: { userProfile } },
                            { view: ViewState.CHAT_BOT, comp: ChatBot, props: { userProfile } },
                            { view: ViewState.VEO_STUDIO, comp: VeoStudio, props: {} },
                            { view: ViewState.IMAGE_STUDIO, comp: ImageStudio, props: {} },
                            { view: ViewState.VOICE_STUDIO, comp: VoiceStudio, props: { userProfile, onSave: (p: any) => { StorageService.Profile.saveProfile(p); setUserProfile(p); } } },
                            { view: ViewState.THERAPY_BOT, comp: TherapyBot, props: { userProfile } },
                        ].map(item => (
                            currentView === item.view && (
                                <motion.div 
                                    key={item.view}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.3, ease: "easeOut" }}
                                    className="h-full overflow-y-auto pb-32 px-4 pt-4 scrollbar-hide"
                                >
                                    <item.comp {...item.props} />
                                </motion.div>
                            )
                        ))}
                    </Suspense>
                </AnimatePresence>
            </main>

            {/* Floating Action Button (FAB) */}
            <AnimatePresence>
                {showFab && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
                        onClick={() => setShowFab(false)}
                    >
                        <div className="absolute bottom-24 right-6 flex flex-col items-end gap-4">
                            {[
                                { id: ViewState.LIVE_AVATAR, label: 'Interview', icon: Mic, color: 'bg-rose-500' },
                                { id: ViewState.IMAGE_STUDIO, label: 'Create Art', icon: ImageIcon, color: 'bg-amber-500' },
                                { id: ViewState.VEO_STUDIO, label: 'Create Video', icon: Video, color: 'bg-blue-500' },
                                { id: ViewState.CHAT_BOT, label: 'Chat', icon: MessageSquare, color: 'bg-emerald-500' },
                                { id: ViewState.JOURNAL, label: 'Write Memory', icon: PenTool, color: 'bg-slate-900 dark:bg-white dark:text-slate-900' },
                            ].map((action, i) => (
                                <motion.button
                                    key={action.id}
                                    initial={{ x: 20, opacity: 0, scale: 0.8 }}
                                    animate={{ x: 0, opacity: 1, scale: 1 }}
                                    transition={{ delay: i * 0.05, type: "spring" }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewChange(action.id);
                                    }}
                                    className="flex items-center gap-3 group"
                                >
                                    <span className="bg-popover text-popover-foreground text-xs font-bold px-3 py-1.5 rounded-lg shadow-md border border-border">{action.label}</span>
                                    <div className={`w-12 h-12 rounded-full shadow-xl flex items-center justify-center text-white transition-transform group-hover:scale-110 ${action.color}`}>
                                        <action.icon className="w-5 h-5" />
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
                    "fixed bottom-24 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center transition-all duration-300 hover:shadow-2xl active:scale-90",
                    showFab ? "rotate-45 bg-destructive text-white" : ""
                )}
            >
                <Plus className="w-6 h-6" />
            </button>

            {/* Bottom Tab Bar (Mobile Navigation) */}
            <nav className="fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-xl border-t border-border pb-safe z-40">
                <div className="flex justify-around items-center h-16">
                    {[
                        { id: ViewState.HOME, label: 'Home', icon: Home },
                        { id: ViewState.DIGITAL_SELF, label: 'Persona', icon: User },
                        { id: ViewState.JOURNAL, label: 'Journal', icon: Book },
                        { id: ViewState.PROFILE, label: 'Profile', icon: Settings },
                    ].map(tab => {
                        const isActive = currentView === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => handleViewChange(tab.id)}
                                className="flex-1 flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
                            >
                                <motion.div 
                                    className={cn("p-1.5 rounded-xl transition-colors relative", isActive ? "bg-primary/10 text-primary" : "text-muted-foreground")}
                                    whileTap={{ scale: 0.9 }}
                                >
                                    <tab.icon className={cn("w-6 h-6", isActive && "fill-current")} />
                                    {isActive && <motion.div layoutId="nav-pill" className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full" />}
                                </motion.div>
                                <span className={cn("text-[10px] font-medium transition-colors", isActive ? "text-primary" : "text-muted-foreground")}>{tab.label}</span>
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
