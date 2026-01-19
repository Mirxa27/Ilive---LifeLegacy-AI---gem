
import React, { useState, useEffect } from 'react';
import { Lock, Delete, Check, ShieldCheck, AlertCircle, Fingerprint } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PinLockProps {
    mode: 'unlock' | 'setup';
    correctPin?: string;
    onSuccess: (pin?: string) => void;
    onCancel?: () => void;
}

const PinLock: React.FC<PinLockProps> = ({ mode, correctPin, onSuccess, onCancel }) => {
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [step, setStep] = useState<'enter' | 'create' | 'confirm'>('enter');
    const [error, setError] = useState('');
    const [isSuccess, setIsSuccess] = useState(false);

    useEffect(() => {
        if (mode === 'setup') {
            setStep('create');
        } else {
            setStep('enter');
        }
    }, [mode]);

    const handlePress = (num: string) => {
        setError('');
        if (step === 'enter' || step === 'create') {
            if (pin.length < 4) setPin(prev => prev + num);
        } else {
            if (confirmPin.length < 4) setConfirmPin(prev => prev + num);
        }
    };

    const handleDelete = () => {
        setError('');
        if (step === 'enter' || step === 'create') {
            setPin(prev => prev.slice(0, -1));
        } else {
            setConfirmPin(prev => prev.slice(0, -1));
        }
    };

    const handleSubmit = () => {
        if (mode === 'unlock') {
            if (pin === correctPin) {
                setIsSuccess(true);
                setTimeout(() => onSuccess(), 800);
            } else {
                setError('Incorrect Credentials');
                // Shake effect logic would go here ideally
                setTimeout(() => setPin(''), 500);
            }
        } else {
            // Setup Mode
            if (step === 'create') {
                if (pin.length !== 4) return;
                setStep('confirm');
            } else {
                if (confirmPin === pin) {
                    setIsSuccess(true);
                    setTimeout(() => onSuccess(pin), 800);
                } else {
                    setError('Mismatch Detected');
                    setConfirmPin('');
                    setPin('');
                    setStep('create');
                }
            }
        }
    };

    useEffect(() => {
        if (mode === 'unlock' && pin.length === 4) {
            handleSubmit();
        }
        if (mode === 'setup' && step === 'create' && pin.length === 4) {
            setTimeout(() => setStep('confirm'), 300);
        }
        if (mode === 'setup' && step === 'confirm' && confirmPin.length === 4) {
            handleSubmit();
        }
    }, [pin, confirmPin]);

    const getTitle = () => {
        if (mode === 'unlock') return 'Identity Verification';
        if (step === 'create') return 'Initialize Security';
        return 'Verify Sequence';
    };

    const dots = (step === 'confirm' ? confirmPin.length : pin.length);

    return (
        <div className="fixed inset-0 z-[100] bg-[#020617] flex items-center justify-center p-4 selection:bg-legacy-gold/30">
            {/* Background Texture */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] pointer-events-none"></div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-legacy-gold/5 pointer-events-none"></div>

            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-sm relative z-10"
            >
                <div className="flex flex-col items-center mb-12">
                    <div className="relative mb-8">
                        <div className="absolute inset-0 bg-legacy-gold/20 blur-xl rounded-full animate-pulse"></div>
                        <div className={`w-20 h-20 bg-black rounded-3xl flex items-center justify-center border-2 shadow-2xl relative z-10 transition-colors duration-500 ${isSuccess ? 'border-emerald-500 text-emerald-500' : 'border-legacy-gold text-legacy-gold'}`}>
                            {isSuccess ? <Check className="w-10 h-10" /> : <Fingerprint className="w-10 h-10" />}
                        </div>
                    </div>
                    
                    <h2 className="text-2xl font-bold font-serif text-white tracking-wide mb-2">{getTitle()}</h2>
                    <p className={`text-xs font-bold uppercase tracking-[0.2em] h-5 transition-colors ${error ? 'text-red-500' : 'text-slate-500'}`}>
                        {error || "Enter 4-Digit Passcode"}
                    </p>
                </div>

                {/* Status Dots */}
                <div className="flex justify-center gap-6 mb-12">
                    {[0, 1, 2, 3].map(i => (
                        <motion.div 
                            key={i}
                            initial={false}
                            animate={{ 
                                scale: dots > i ? 1.2 : 1,
                                backgroundColor: dots > i ? (isSuccess ? '#10b981' : '#B4941F') : 'rgba(255,255,255,0.1)',
                                borderColor: dots > i ? (isSuccess ? '#10b981' : '#B4941F') : 'rgba(255,255,255,0.1)'
                            }}
                            className="w-4 h-4 rounded-full border-2 transition-all duration-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]"
                        />
                    ))}
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-3 gap-x-8 gap-y-6 max-w-[280px] mx-auto">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                        <button
                            key={num}
                            onClick={() => handlePress(num.toString())}
                            className="w-20 h-20 rounded-full text-2xl font-light text-white hover:bg-white/5 active:bg-legacy-gold/20 active:scale-95 transition-all outline-none border border-transparent hover:border-white/10"
                        >
                            {num}
                        </button>
                    ))}
                    <div className="w-20 h-20"></div>
                    <button
                        onClick={() => handlePress('0')}
                        className="w-20 h-20 rounded-full text-2xl font-light text-white hover:bg-white/5 active:bg-legacy-gold/20 active:scale-95 transition-all outline-none border border-transparent hover:border-white/10"
                    >
                        0
                    </button>
                    <button
                        onClick={handleDelete}
                        className="w-20 h-20 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 active:scale-95 transition-all outline-none"
                    >
                        <Delete className="w-6 h-6" />
                    </button>
                </div>

                {onCancel && (
                    <button onClick={onCancel} className="mt-12 w-full text-xs font-black uppercase tracking-[0.2em] text-slate-600 hover:text-white transition-colors">
                        Abort Sequence
                    </button>
                )}
            </motion.div>
        </div>
    );
};

export default PinLock;
