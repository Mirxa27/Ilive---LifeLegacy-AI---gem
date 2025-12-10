import React, { useState, useEffect, Suspense } from 'react';
import { ViewState, UserProfileData } from './types';
import authService from './services/authService';
import databaseService from './services/databaseService';
import { 
  Home,
  User,
  Book,
  Menu,
  X,
  Plus,
  Settings,
  Mic,
  Video,
  Image as ImageIcon,
  MessageSquare,
  LogOut,
  Sparkles,
  HeartHandshake,
  ChevronRight
} from 'lucide-react';

import Logo from './components/Logo';
import Loading from './components/Loading';
import ErrorBoundary from './components/ErrorBoundary';

// Lazy Loaded Components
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

// Toast Helper
const showToast = (text: string, type: 'info' | 'error' | 'success' = 'info') => {
  if (typeof window !== 'undefined' && (window as any).Toastify) {
    const colors = {
      info: '#0ea5e9',
      error: '#ef4444',
      success: '#10b981'
    };
    (window as any).Toastify({
      text,
      duration: 3000,
      gravity: "top",
      position: "right",
      style: { background: colors[type], borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
    }).showToast();
  } else {
    console.log(text);
  }
};

const App = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.LANDING);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileData>({
    name: 'Legacy User',
    bio: 'Preserving my story for the future.',
    email: 'user@example.com'
  });

  // Check Auth and Onboarding status on load
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await checkAuthAndRedirect();
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        setCurrentView(ViewState.LANDING);
      }
    };

    initializeAuth();
  }, []);

  const checkAuthAndRedirect = async () => {
    try {
      const user = await authService.getCurrentUser();

      if (!user) {
        setCurrentView(ViewState.LANDING);
        return;
      }

      // If authenticated, load profile from database
      const profile = await databaseService.getProfile(user.id);

      if (profile) {
        setUserProfile({
          name: profile.name || 'Legacy User',
          bio: profile.bio || '',
          email: profile.email || user.email,
          avatar_url: profile.avatar_url,
          personality_archetype: profile.personality_archetype,
          personality_traits: profile.personality_traits,
        });

        // Check onboarding - if personality traits exist, user has been onboarded
        const hasCompletedOnboarding = !!profile.personality_archetype;

        if (!hasCompletedOnboarding) {
          setCurrentView(ViewState.ONBOARDING);
        } else {
          if (currentView === ViewState.LANDING || currentView === ViewState.ONBOARDING) {
            setCurrentView(ViewState.HOME);
          }
        }
      } else {
        // Profile doesn't exist, initialize it
        const newProfile = await databaseService.initializeUserProfile(user.id, user.email || '');
        setUserProfile({
          name: newProfile.name || 'Legacy User',
          bio: newProfile.bio || '',
          email: newProfile.email || user.email,
        });
        setCurrentView(ViewState.ONBOARDING);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setCurrentView(ViewState.LANDING);
    }
  };

  const handleLoginSuccess = () => {
      checkAuthAndRedirect();
  };

  const handleLogout = async () => {
    if (confirm("Are you sure you want to sign out?")) {
      try {
        await authService.logout();
        setCurrentView(ViewState.LANDING);
        setUserProfile({
          name: 'Legacy User',
          bio: 'Preserving my story for the future.',
          email: 'user@example.com'
        });
      } catch (error) {
        console.error('Logout failed:', error);
      }
    }
  };

  const handleSaveProfile = async (newProfile: UserProfileData) => {
    try {
      const user = await authService.getCurrentUser();
      if (!user) throw new Error('Not authenticated');

      await databaseService.upsertProfile(user.id, {
        name: newProfile.name,
        bio: newProfile.bio,
        email: newProfile.email,
        avatar_url: newProfile.avatar_url,
      });

      setUserProfile(newProfile);
      showToast("Profile updated successfully", 'success');
    } catch (error) {
      console.error('Profile save failed:', error);
      showToast("Failed to save profile", 'error');
    }
  };

  const handleViewChange = (view: ViewState) => {
    setCurrentView(view);
    setMobileMenuOpen(false); 
    setFabOpen(false);
  };

  const handleOnboardingComplete = async (suggestedView?: ViewState) => {
    try {
      const user = await authService.getCurrentUser();
      if (!user) throw new Error('Not authenticated');

      // Reload profile from database to get latest personality data
      const profile = await databaseService.getProfile(user.id);
      if (profile) {
        setUserProfile({
          name: profile.name || 'Legacy User',
          bio: profile.bio || '',
          email: profile.email || user.email,
          avatar_url: profile.avatar_url,
          personality_archetype: profile.personality_archetype,
          personality_traits: profile.personality_traits,
        });
      }
    } catch (error) {
      console.error('Failed to load profile after onboarding:', error);
    }

    setCurrentView(suggestedView || ViewState.HOME);
  };

  // Main Tab Navigation
  const TABS = [
      { id: ViewState.HOME, label: 'Home', icon: Home },
      { id: ViewState.DIGITAL_SELF, label: 'Digital Self', icon: User },
      { id: ViewState.JOURNAL, label: 'Journal', icon: Book },
      { id: ViewState.PROFILE, label: 'Profile', icon: Settings },
  ];

  const FAB_ACTIONS = [
      { id: ViewState.LIVE_AVATAR, label: 'Interview', icon: Mic, color: 'bg-rose-500' },
      { id: ViewState.IMAGE_STUDIO, label: 'Visual Art', icon: ImageIcon, color: 'bg-amber-500' },
      { id: ViewState.VEO_STUDIO, label: 'Video', icon: Video, color: 'bg-blue-500' },
  ];

  // VIEW ROUTING
  if (currentView === ViewState.LANDING) {
      return (
        <ErrorBoundary>
            <Suspense fallback={<Loading text="Initializing Legacy System..." />}>
                <LandingPage onLoginSuccess={handleLoginSuccess} />
            </Suspense>
        </ErrorBoundary>
      );
  }

  if (currentView === ViewState.ONBOARDING) {
      return (
        <ErrorBoundary>
            <Suspense fallback={<Loading text="Preparing Onboarding..." />}>
                <Onboarding onComplete={handleOnboardingComplete} />
            </Suspense>
        </ErrorBoundary>
      );
  }

  return (
    <ErrorBoundary>
    <div className="flex h-screen bg-legacy-paper text-slate-800 overflow-hidden font-sans selection:bg-legacy-gold/30 relative">
      
      {/* Desktop Sidebar (Left) */}
      <aside className="hidden md:flex flex-col w-72 glass-panel-dark z-30 transition-all duration-300 relative">
        {/* Background Gradient Accent */}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-slate-800 to-slate-900 opacity-90 -z-10"></div>
        
        <div className="p-8 flex items-center gap-4 cursor-pointer group" onClick={() => handleViewChange(ViewState.HOME)}>
             <Logo size="sm" animated={false} />
             <div>
                <h1 className="text-xl font-bold font-serif text-white tracking-wide group-hover:text-legacy-gold transition-colors">Ilive</h1>
                <p className="text-[10px] uppercase tracking-[0.2em] text-legacy-gold font-medium">Legacy AI</p>
             </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-2 overflow-y-auto scrollbar-hide">
             {TABS.map(tab => (
                 <button
                    key={tab.id}
                    onClick={() => handleViewChange(tab.id)}
                    className={`flex items-center w-full px-5 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${currentView === tab.id ? 'bg-white/10 text-white shadow-inner-light' : 'hover:bg-white/5 text-slate-400 hover:text-white'}`}
                 >
                     <tab.icon className={`w-5 h-5 mr-3 transition-colors ${currentView === tab.id ? 'text-legacy-gold' : 'text-slate-500 group-hover:text-slate-300'}`} />
                     <span className="font-medium tracking-wide">{tab.label}</span>
                     {currentView === tab.id && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-legacy-gold rounded-r-full"></div>}
                 </button>
             ))}

            <div className="my-6 border-t border-white/5 mx-4"></div>
            
            {/* Tools Section */}
            <p className="px-5 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">Creative Studio</p>
            {[
                {id: ViewState.LIVE_AVATAR, label: 'Live Interview', icon: Mic},
                {id: ViewState.CHAT_BOT, label: 'Wisdom Chat', icon: MessageSquare},
                {id: ViewState.IMAGE_STUDIO, label: 'Visual Studio', icon: ImageIcon},
                {id: ViewState.VEO_STUDIO, label: 'Motion Legacy', icon: Video},
                {id: ViewState.VOICE_STUDIO, label: 'Voice Studio', icon: Mic},
            ].map(tool => (
                <button
                    key={tool.id}
                    onClick={() => handleViewChange(tool.id)}
                    className={`flex items-center justify-between w-full px-5 py-2.5 rounded-lg text-sm transition-all group ${currentView === tool.id ? 'text-white bg-white/5' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                >
                    <div className="flex items-center">
                        <tool.icon className={`w-4 h-4 mr-3 ${currentView === tool.id ? 'text-legacy-gold' : 'group-hover:text-legacy-gold transition-colors'}`} />
                        {tool.label}
                    </div>
                </button>
            ))}

            <div className="my-6 border-t border-white/5 mx-4"></div>
            
            {/* Wellness Section */}
            <p className="px-5 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">Wellness</p>
            <button
                onClick={() => handleViewChange(ViewState.THERAPY_BOT)}
                className={`flex items-center w-full px-5 py-3 rounded-xl text-sm transition-all group border border-transparent ${currentView === ViewState.THERAPY_BOT ? 'text-teal-200 bg-teal-900/30 border-teal-500/20' : 'text-slate-400 hover:text-teal-200 hover:bg-teal-900/20'}`}
            >
                <HeartHandshake className="w-4 h-4 mr-3 text-teal-500" />
                Mindful Companion
            </button>
        </nav>

        <div className="p-6 border-t border-white/5 bg-black/10">
             <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-2 text-xs font-medium text-slate-400 hover:text-red-300 transition-colors">
                <LogOut className="w-4 h-4" />
                Sign Out
             </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto relative w-full bg-legacy-paper scroll-smooth pb-24 md:pb-0">
        
        {/* Mobile Header */}
        <div className="md:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex justify-between items-center shadow-sm">
             <div className="flex items-center gap-2">
                <Logo size="sm" animated={false} />
                <span className="font-bold text-slate-900 font-serif tracking-wide">Ilive</span>
             </div>
             <button onClick={() => setMobileMenuOpen(true)} className="p-2 text-slate-600 hover:bg-slate-50 rounded-lg">
                <Menu className="w-6 h-6" />
             </button>
        </div>

        {/* Content Container */}
        <div className="p-4 md:p-10 max-w-7xl mx-auto min-h-full animate-fade-in">
            <Suspense fallback={<Loading />}>
                {currentView === ViewState.HOME && <HomeFeed userProfile={userProfile} onNavigate={handleViewChange} />}
                {currentView === ViewState.DIGITAL_SELF && <DigitalSelf userProfile={userProfile} onNavigate={handleViewChange} onSave={handleSaveProfile} />}
                {currentView === ViewState.JOURNAL && <LifeJournal />}
                {currentView === ViewState.PROFILE && <UserProfile profile={userProfile} onSave={handleSaveProfile} />}
                
                {/* Tool Views */}
                {currentView === ViewState.LIVE_AVATAR && <LiveAvatar userProfile={userProfile} />}
                {currentView === ViewState.VEO_STUDIO && <VeoStudio />}
                {currentView === ViewState.IMAGE_STUDIO && <ImageStudio />}
                {currentView === ViewState.VOICE_STUDIO && <VoiceStudio userProfile={userProfile} onSave={handleSaveProfile} />}
                {currentView === ViewState.CHAT_BOT && <ChatBot userProfile={userProfile} />}
                {currentView === ViewState.THERAPY_BOT && <TherapyBot userProfile={userProfile} />}
            </Suspense>
        </div>
      </main>

      {/* Floating Action Button (FAB) - Mobile & Desktop */}
      <div className="fixed bottom-24 md:bottom-10 right-6 z-50 flex flex-col items-end gap-4 pointer-events-none">
           {/* Actions Menu */}
           <div className={`flex flex-col items-end gap-3 transition-all duration-300 ${fabOpen ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
                {FAB_ACTIONS.map(action => (
                    <button 
                        key={action.id}
                        onClick={() => handleViewChange(action.id)}
                        className="flex items-center gap-3 group"
                    >
                        <span className="bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">{action.label}</span>
                        <div className={`w-12 h-12 rounded-full shadow-lg shadow-black/20 flex items-center justify-center text-white transition-transform hover:scale-110 ${action.color}`}>
                            <action.icon className="w-5 h-5" />
                        </div>
                    </button>
                ))}
           </div>

           {/* FAB Toggle */}
           <button 
                onClick={() => setFabOpen(!fabOpen)}
                className={`w-14 h-14 rounded-full bg-slate-900 text-legacy-gold shadow-2xl shadow-slate-900/30 flex items-center justify-center transition-all hover:scale-105 active:scale-95 pointer-events-auto border border-legacy-gold/20 ${fabOpen ? 'rotate-45 bg-slate-800' : ''}`}
           >
                <Plus className="w-7 h-7" />
           </button>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 z-40 pb-safe flex justify-around items-center h-20 shadow-[0_-5px_20px_rgba(0,0,0,0.03)]">
         {TABS.map(tab => {
             const isActive = currentView === tab.id;
             return (
                 <button
                    key={tab.id}
                    onClick={() => handleViewChange(tab.id)}
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1.5 transition-colors ${isActive ? 'text-slate-900' : 'text-slate-400'}`}
                 >
                     <tab.icon className={`w-6 h-6 ${isActive ? 'fill-current' : 'stroke-[1.5]'}`} />
                     <span className={`text-[10px] font-bold ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>{tab.label}</span>
                 </button>
             )
         })}
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
               <div className="absolute right-0 top-0 bottom-0 w-[80%] max-w-xs bg-white shadow-2xl p-6 flex flex-col animate-slide-up overflow-y-auto">
                    <div className="flex justify-between items-center mb-8">
                        <span className="font-bold text-2xl font-serif text-slate-900">Menu</span>
                        <button onClick={() => setMobileMenuOpen(false)} className="p-2 bg-slate-100 rounded-full"><X className="w-5 h-5" /></button>
                    </div>
                    
                    <div className="space-y-3">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Creative Suite</p>
                        {[
                            {id: ViewState.LIVE_AVATAR, label: 'Live Interview', icon: Mic},
                            {id: ViewState.CHAT_BOT, label: 'Wisdom Chat', icon: MessageSquare},
                            {id: ViewState.IMAGE_STUDIO, label: 'Visual Studio', icon: ImageIcon},
                            {id: ViewState.VEO_STUDIO, label: 'Motion Legacy', icon: Video},
                            {id: ViewState.VOICE_STUDIO, label: 'Voice Studio', icon: Mic},
                        ].map(tool => (
                            <button
                                key={tool.id}
                                onClick={() => handleViewChange(tool.id)}
                                className="flex items-center justify-between w-full px-4 py-3.5 rounded-xl bg-slate-50 text-slate-700 font-medium active:scale-95 transition-transform"
                            >
                                <div className="flex items-center">
                                    <tool.icon className="w-5 h-5 mr-3 text-brand-600" />
                                    {tool.label}
                                </div>
                                <ChevronRight className="w-4 h-4 text-slate-300" />
                            </button>
                        ))}
                        
                        <div className="h-4"></div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Wellness</p>
                        <button
                                onClick={() => handleViewChange(ViewState.THERAPY_BOT)}
                                className="flex items-center justify-between w-full px-4 py-3.5 rounded-xl bg-teal-50 text-teal-800 font-medium active:scale-95 transition-transform border border-teal-100"
                            >
                                <div className="flex items-center">
                                    <HeartHandshake className="w-5 h-5 mr-3 text-teal-500" />
                                    Mindful Companion
                                </div>
                                <ChevronRight className="w-4 h-4 text-teal-300" />
                            </button>
                    </div>

                    <div className="mt-auto border-t border-slate-100 pt-6">
                        <button onClick={handleLogout} className="flex items-center gap-2 text-red-500 font-bold w-full justify-center py-3 bg-red-50 rounded-xl">
                            <LogOut className="w-5 h-5" /> Sign Out
                        </button>
                    </div>
               </div>
          </div>
      )}
    </div>
    </ErrorBoundary>
  );
};

export default App;
