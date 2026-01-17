
import React, { useState, useEffect } from 'react';
import { ArrowRight, Sparkles, BrainCircuit, Check, Mic, ImageIcon, Hourglass, Zap, ChevronRight, Fingerprint } from 'lucide-react';
import { ViewState, PersonalityProfile, UserProfileData } from '../types';
import { analyzePersonality } from '../services/geminiService';
import StorageService from '../services/storageService';
import Logo from './Logo';
import { motion, AnimatePresence } from 'framer-motion';

interface OnboardingProps {
    onComplete: (suggestedView?: ViewState) => void;
}

const QUESTIONS = [
    "When you are gone, what is the single truth you wish to leave behind for your lineage?",
    "Describe a moment in your life where you felt completely infinite and untethered.",
    "If your consciousness could be distilled into three core virtues, what would they be?",
    "What does 'legacy' mean to you: A monument, a lesson, or a feeling?",
    "If you could relive one temporal coordinate (day) from your past, precisely which one would it be?"
];

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
    const [step, setStep] = useState<'intro' | 'questions' | 'analyzing' | 'result'>('intro');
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
                
                const currentProfile = StorageService.Profile.getProfile();
                const updatedProfile: UserProfileData = {
                    ...currentProfile,
                    bio: result.description,
                    personality: result
                };
                StorageService.Profile.saveProfile(updatedProfile);
                StorageService.AppState.completeOnboarding();
                
                setStep('result');
            } catch (e) {
                console.error(e);
                StorageService.AppState.completeOnboarding();
                onComplete();
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#020617] text-white flex flex-col items-center justify-center p-6 overflow-hidden selection:bg-legacy-gold/30">
            {/* Ambient Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,rgba(180,148,31,0.05)_0%,transparent_50%)] animate-pulse-slow"></div>
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03]"></div>
            </div>

            <AnimatePresence mode="wait">
                {step === 'intro' && (
                    <motion.div 
                        key="intro"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.1 }}
                        transition={{ duration: 0.8 }}
                        className="text-center max-w-lg z-10"
                    >
                        <div className="mb-12 flex justify-center">
                            <Logo size="xl" animated={true} />
                        </div>
                        
                        <h1 className="text-5xl font-bold font-serif mb-6 tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-400">Protocol: Initialization</h1>
                        <p className="text-xl text-slate-400 mb-12 leading-relaxed font-light px-4">
                            You are entering a secure digital sanctuary. We will now begin the calibration process to map your cognitive topology.
                        </p>
                        <button 
                            onClick={handleStart}
                            className="group bg-white text-slate-950 px-12 py-5 rounded-[1.5rem] text-sm font-black uppercase tracking-[0.2em] shadow-[0_0_40px_rgba(255,255,255,0.1)] transition-all hover:scale-105 active:scale-95 flex items-center gap-4 mx-auto"
                        >
                            Begin Calibration
                            <Fingerprint className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        </button>
                    </motion.div>
                )}

                {step === 'questions' && (
                    <motion.div 
                        key="questions"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="w-full max-w-3xl z-10"
                    >
                        <div className="bg-white/[0.03] backdrop-blur-2xl rounded-[3rem] shadow-2xl p-8 md:p-14 border border-white/10 relative overflow-hidden">
                            {/* Progress Bar */}
                            <div className="absolute top-0 left-0 h-1 bg-white/5 w-full">
                                <motion.div 
                                    className="h-full bg-legacy-gold shadow-[0_0_10px_#B4941F]"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${((currentQuestionIndex + 1) / QUESTIONS.length) * 100}%` }}
                                    transition={{ duration: 0.5 }}
                                ></motion.div>
                            </div>

                            <div className="mb-12">
                                <span className="text-[10px] font-black text-legacy-gold uppercase tracking-[0.3em] mb-6 block flex items-center gap-2">
                                    <BrainCircuit className="w-4 h-4" /> Node {currentQuestionIndex + 1} / {QUESTIONS.length}
                                </span>
                                <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight font-serif min-h-[120px]">
                                    {QUESTIONS[currentQuestionIndex]}
                                </h2>
                            </div>

                            <div className="relative group">
                                <textarea
                                    value={currentAnswer}
                                    onChange={(e) => setCurrentAnswer(e.target.value)}
                                    className="w-full h-48 bg-black/20 border border-white/10 rounded-[2rem] p-8 text-xl text-white focus:bg-black/40 focus:border-legacy-gold/50 outline-none resize-none mb-10 transition-all placeholder:text-white/20 font-serif italic leading-relaxed"
                                    placeholder="Input your truth here..."
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleNextQuestion();
                                        }
                                    }}
                                />
                                <div className="absolute bottom-4 right-4 text-[10px] font-bold uppercase tracking-widest text-white/20 pointer-events-none">
                                    Encrypted Input
                                </div>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest flex items-center gap-2">
                                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> Uplink Secure
                                </span>
                                <button 
                                    onClick={handleNextQuestion}
                                    disabled={!currentAnswer.trim()}
                                    className="bg-white text-slate-900 disabled:bg-white/10 disabled:text-white/20 px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg active:scale-95 flex items-center gap-3 hover:bg-legacy-gold hover:text-white"
                                >
                                    {currentQuestionIndex === QUESTIONS.length - 1 ? 'Seal Responses' : 'Next Node'}
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 'analyzing' && (
                    <motion.div 
                        key="analyzing"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-center z-10"
                    >
                        <div className="relative mb-16 inline-block">
                             <div className="absolute inset-0 bg-legacy-gold/20 blur-[100px] rounded-full animate-pulse"></div>
                             <Logo size="2xl" animated={true} />
                        </div>
                        <div className="flex flex-col items-center gap-6">
                             <div className="flex justify-center gap-3">
                                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="w-3 h-3 bg-legacy-gold rounded-full"></motion.div>
                                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-3 h-3 bg-legacy-gold rounded-full"></motion.div>
                                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-3 h-3 bg-legacy-gold rounded-full"></motion.div>
                             </div>
                             <h2 className="text-3xl font-bold text-white font-serif tracking-tight">Neural Synthesis</h2>
                             <p className="text-sm text-slate-400 font-mono uppercase tracking-widest">Integrating inputs • Establishing baseline...</p>
                        </div>
                    </motion.div>
                )}

                {step === 'result' && profile && (
                    <motion.div 
                        key="result"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="max-w-md w-full z-10"
                    >
                        <div className="bg-white/[0.03] backdrop-blur-2xl rounded-[3rem] shadow-2xl overflow-hidden border border-white/10">
                            <div className="bg-gradient-to-br from-legacy-gold via-amber-600 to-amber-900 p-12 text-center relative overflow-hidden">
                                <Sparkles className="w-64 h-64 text-white absolute -top-16 -right-16 opacity-10 rotate-12" />
                                <div className="relative z-10">
                                    <div className="inline-block px-4 py-1.5 rounded-full border border-white/20 bg-black/10 backdrop-blur-md mb-6">
                                        <span className="text-white font-black uppercase tracking-[0.3em] text-[10px]">Archetype Identified</span>
                                    </div>
                                    <h1 className="text-5xl font-bold text-white mb-2 font-serif drop-shadow-lg">{profile.archetype}</h1>
                                </div>
                            </div>
                            <div className="p-10">
                                <div className="flex flex-wrap gap-2 mb-10 justify-center">
                                    {profile.traits.map((trait, i) => (
                                        <span key={i} className="bg-white/5 text-slate-300 px-4 py-2 rounded-xl text-[10px] font-bold border border-white/10 uppercase tracking-wider">
                                            {trait}
                                        </span>
                                    ))}
                                </div>
                                <p className="text-slate-300 leading-loose text-center mb-12 font-serif italic text-lg px-4 border-l-2 border-legacy-gold/30 pl-6">
                                    "{profile.description}"
                                </p>
                                
                                <button 
                                    onClick={() => onComplete(profile.suggestedFeature)}
                                    className="w-full bg-white text-slate-950 py-6 rounded-2xl font-black text-sm uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-4 shadow-[0_0_30px_rgba(255,255,255,0.1)] hover:scale-[1.02] active:scale-95 group"
                                >
                                    <Zap className="w-5 h-5 fill-current" />
                                    Access Mainframe
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Onboarding;
