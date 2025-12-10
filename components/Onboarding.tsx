
import React, { useState } from 'react';
import { ArrowRight, Sparkles, BrainCircuit, Check, Mic, ImageIcon, Hourglass, Zap, ChevronRight } from 'lucide-react';
import { ViewState, PersonalityProfile, UserProfileData } from '../types';
import { analyzePersonality } from '../services/geminiService';
import StorageService from '../services/storageService';
import Logo from './Logo';

interface OnboardingProps {
    onComplete: (suggestedView?: ViewState) => void;
}

const QUESTIONS = [
    "What is the most important lesson you want to pass down to future generations?",
    "Which activity makes you lose track of time because you enjoy it so much?",
    "How would your closest friends describe you in three words?",
    "What does 'legacy' mean to you personally?",
    "If you could relive one day from your past, which day would it be?"
];

const getFeatureLabel = (view?: string) => {
    switch (view) {
        case 'LIVE_AVATAR': return 'Live Interview';
        case 'IMAGE_STUDIO': return 'Visual Studio';
        case 'MEMORY_CAPSULES': return 'Memory Capsules';
        default: return 'Dashboard';
    }
};

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
    const [step, setStep] = useState<'intro' | 'questions' | 'analyzing' | 'result' | 'tour'>('intro');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<string[]>([]);
    const [currentAnswer, setCurrentAnswer] = useState('');
    const [profile, setProfile] = useState<PersonalityProfile | null>(null);

    const handleStart = () => setStep('questions');

    const handleNextQuestion = async () => {
        if (!currentAnswer.trim()) return;
        
        const newAnswers = [...answers, currentAnswer];
        setAnswers(newAnswers);
        setCurrentAnswer('');

        if (currentQuestionIndex < QUESTIONS.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        } else {
            setStep('analyzing');
            try {
                const result = await analyzePersonality(newAnswers);
                setProfile(result);
                
                // Save to user profile immediately
                const currentProfile = StorageService.Profile.getProfile();
                const updatedProfile: UserProfileData = {
                    ...currentProfile,
                    bio: result.description, // Use AI description as bio
                    personality: result
                };
                StorageService.Profile.saveProfile(updatedProfile);
                StorageService.AppState.completeOnboarding();
                
                setStep('result');
            } catch (e) {
                console.error(e);
                // Fallback if error, just go to dashboard
                StorageService.AppState.completeOnboarding();
                onComplete();
            }
        }
    };

    const handleFinish = () => {
        onComplete(profile?.suggestedFeature as ViewState);
    };

    if (step === 'intro') {
        return (
            <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <div className="absolute inset-0 bg-gradient-to-b from-brand-50/50 to-white -z-10"></div>
                <div className="mb-12 transform hover:scale-105 transition-transform duration-700 drop-shadow-xl">
                    <Logo size="xl" animated={true} />
                </div>
                
                <h1 className="text-5xl font-bold font-serif text-slate-900 mb-6 tracking-tight">Welcome to Ilive</h1>
                <p className="text-xl text-slate-500 max-w-lg mb-12 leading-relaxed font-light">
                    A digital sanctuary to preserve your stories, voice, and memories. 
                    Let's begin by discovering your legacy archetype.
                </p>
                <button 
                    onClick={handleStart}
                    className="group bg-slate-900 hover:bg-slate-800 text-white px-12 py-5 rounded-2xl text-lg font-bold shadow-xl shadow-slate-900/20 transition-all flex items-center gap-3 hover:-translate-y-1 active:scale-95"
                >
                    Begin Journey
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
            </div>
        );
    }

    if (step === 'questions') {
        return (
            <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col items-center justify-center p-6 animate-fade-in">
                <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-8 md:p-12 border border-slate-100 relative overflow-hidden">
                    {/* Progress Bar */}
                    <div className="absolute top-0 left-0 h-1.5 bg-slate-100 w-full">
                        <div 
                            className="h-full bg-brand-600 transition-all duration-700 ease-out"
                            style={{ width: `${((currentQuestionIndex + 1) / QUESTIONS.length) * 100}%` }}
                        ></div>
                    </div>

                    <div className="mb-10">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-xs font-bold text-brand-600 uppercase tracking-widest bg-brand-50 px-3 py-1 rounded-full">Question {currentQuestionIndex + 1} of {QUESTIONS.length}</span>
                        </div>
                        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 leading-tight font-serif">
                            {QUESTIONS[currentQuestionIndex]}
                        </h2>
                    </div>

                    <textarea
                        value={currentAnswer}
                        onChange={(e) => setCurrentAnswer(e.target.value)}
                        className="w-full h-40 bg-slate-50 border border-slate-200 rounded-2xl p-6 text-lg focus:bg-white focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 outline-none resize-none mb-8 transition-all placeholder:text-slate-300"
                        placeholder="Type your answer here..."
                        autoFocus
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleNextQuestion();
                            }
                        }}
                    />

                    <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-400 font-medium">Press Enter to continue</span>
                        <button 
                            onClick={handleNextQuestion}
                            disabled={!currentAnswer.trim()}
                            className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white px-10 py-4 rounded-xl font-bold transition-all shadow-lg shadow-slate-900/10 hover:shadow-slate-900/20 active:scale-95 flex items-center gap-2"
                        >
                            {currentQuestionIndex === QUESTIONS.length - 1 ? 'Analyze Personality' : 'Next'}
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'analyzing') {
        return (
            <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <div className="relative mb-12">
                     <Logo size="lg" animated={true} />
                     <div className="absolute -bottom-20 left-1/2 transform -translate-x-1/2 w-64 text-center">
                         <div className="flex justify-center gap-2 mb-4">
                            <div className="w-2.5 h-2.5 bg-brand-600 rounded-full animate-bounce"></div>
                            <div className="w-2.5 h-2.5 bg-brand-600 rounded-full animate-bounce delay-100"></div>
                            <div className="w-2.5 h-2.5 bg-brand-600 rounded-full animate-bounce delay-200"></div>
                         </div>
                         <h2 className="text-xl font-bold text-slate-900 font-serif">Weaving your story</h2>
                         <p className="text-sm text-slate-500 mt-2">Connecting your memories to finding your archetype...</p>
                     </div>
                </div>
            </div>
        );
    }

    if (step === 'result' && profile) {
        return (
            <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center p-6 animate-fade-in">
                <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden transform transition-all hover:scale-[1.02] border border-white/20">
                    <div className="bg-gradient-to-br from-legacy-gold via-amber-500 to-amber-700 p-10 text-center relative overflow-hidden">
                        <Sparkles className="w-64 h-64 text-white absolute -top-16 -right-16 opacity-10 rotate-12 animate-pulse-slow" />
                        <h3 className="text-amber-100 font-bold uppercase tracking-widest text-xs mb-3 opacity-90 border border-amber-200/30 inline-block px-3 py-1 rounded-full backdrop-blur-sm">Your Legacy Archetype</h3>
                        <h1 className="text-5xl font-bold text-white mb-2 font-serif drop-shadow-md">{profile.archetype}</h1>
                    </div>
                    <div className="p-8">
                        <div className="flex flex-wrap gap-2 mb-8 justify-center">
                            {profile.traits.map((trait, i) => (
                                <span key={i} className="bg-amber-50 text-amber-700 px-4 py-1.5 rounded-lg text-sm font-bold border border-amber-100 shadow-sm">
                                    {trait}
                                </span>
                            ))}
                        </div>
                        <p className="text-slate-600 leading-relaxed text-center mb-10 font-medium px-4">
                            {profile.description}
                        </p>
                        
                        {/* Direct Navigation to Suggested Feature */}
                        <div className="mb-6 space-y-3">
                            <button 
                                onClick={() => onComplete(profile.suggestedFeature as ViewState)}
                                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-xl shadow-slate-900/20 hover:-translate-y-1 active:scale-95"
                            >
                                <Zap className="w-5 h-5 fill-current text-legacy-gold" />
                                Start with {getFeatureLabel(profile.suggestedFeature)}
                            </button>
                            
                            <button 
                                onClick={() => setStep('tour')}
                                className="w-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1"
                            >
                                Take the tour
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Tour Step
    return (
        <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 animate-fade-in">
            <div className="max-w-5xl w-full">
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold text-slate-900 mb-4 font-serif">Your Legacy Toolkit</h2>
                    <p className="text-slate-500 text-lg">Everything you need to preserve your story forever.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                    <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 hover:border-blue-200 hover:shadow-lg transition-all group cursor-default">
                        <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <Mic className="w-7 h-7" />
                        </div>
                        <h3 className="font-bold text-xl mb-3 text-slate-900">Live Interview</h3>
                        <p className="text-slate-500 leading-relaxed">Have natural, voice-first conversations with your AI biographer to document your life chapters effortlessly.</p>
                    </div>
                    <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 hover:border-purple-200 hover:shadow-lg transition-all group cursor-default">
                        <div className="w-14 h-14 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <ImageIcon className="w-7 h-7" />
                        </div>
                        <h3 className="font-bold text-xl mb-3 text-slate-900">Visual Studio</h3>
                        <p className="text-slate-500 leading-relaxed">Transform your memories into stunning visual art or analyze old family photos to extract details.</p>
                    </div>
                    <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 hover:border-amber-200 hover:shadow-lg transition-all group cursor-default">
                        <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm">
                            <Hourglass className="w-7 h-7" />
                        </div>
                        <h3 className="font-bold text-xl mb-3 text-slate-900">Time Capsules</h3>
                        <p className="text-slate-500 leading-relaxed">Lock messages, secrets, and advice for your loved ones to be opened only when the time is right.</p>
                    </div>
                </div>

                <div className="text-center">
                    <button 
                        onClick={handleFinish}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-12 py-5 rounded-full font-bold text-lg shadow-xl shadow-slate-900/20 transition-all hover:-translate-y-1 active:scale-95"
                    >
                        Enter Dashboard
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Onboarding;
