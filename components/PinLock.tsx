import React, { useState, useEffect } from 'react';
import { Lock, Delete, Check, ShieldCheck, AlertCircle } from 'lucide-react';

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
                onSuccess();
            } else {
                setError('Incorrect PIN');
                setPin('');
            }
        } else {
            // Setup Mode
            if (step === 'create') {
                if (pin.length !== 4) return;
                setStep('confirm');
            } else {
                if (confirmPin === pin) {
                    onSuccess(pin);
                } else {
                    setError('PINs do not match');
                    setConfirmPin('');
                    setPin('');
                    setStep('create');
                }
            }
        }
    };

    // Auto-submit when 4 digits entered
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
        if (mode === 'unlock') return 'Enter Vault PIN';
        if (step === 'create') return 'Create 4-Digit PIN';
        return 'Confirm PIN';
    };

    return (
        <div className="fixed inset-0 z-[60] bg-slate-900/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in text-white">
            <div className="w-full max-w-sm bg-slate-800/50 rounded-3xl p-8 border border-white/10 shadow-2xl flex flex-col items-center">
                <div className="w-16 h-16 bg-legacy-gold/20 rounded-full flex items-center justify-center mb-6 text-legacy-gold border border-legacy-gold/50">
                    {mode === 'setup' ? <ShieldCheck className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
                </div>
                
                <h2 className="text-2xl font-bold font-serif mb-2">{getTitle()}</h2>
                <p className="text-slate-400 text-sm mb-8 h-5">
                    {error ? <span className="text-red-400 flex items-center gap-1 justify-center"><AlertCircle className="w-3 h-3" /> {error}</span> : "Secure your legacy"}
                </p>

                {/* Dots */}
                <div className="flex gap-4 mb-10">
                    {[0, 1, 2, 3].map(i => (
                        <div 
                            key={i} 
                            className={`w-4 h-4 rounded-full transition-all duration-300 ${
                                (step === 'confirm' ? confirmPin.length : pin.length) > i 
                                ? 'bg-legacy-gold scale-110 shadow-[0_0_10px_#d4af37]' 
                                : 'bg-white/20'
                            }`}
                        />
                    ))}
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-3 gap-6 w-full max-w-[280px]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                        <button
                            key={num}
                            onClick={() => handlePress(num.toString())}
                            className="w-16 h-16 rounded-full bg-white/5 hover:bg-white/10 text-xl font-bold transition-all active:scale-95 active:bg-legacy-gold active:text-slate-900 border border-white/5"
                        >
                            {num}
                        </button>
                    ))}
                    <div className="w-16 h-16"></div>
                    <button
                        onClick={() => handlePress('0')}
                        className="w-16 h-16 rounded-full bg-white/5 hover:bg-white/10 text-xl font-bold transition-all active:scale-95 active:bg-legacy-gold active:text-slate-900 border border-white/5"
                    >
                        0
                    </button>
                    <button
                        onClick={handleDelete}
                        className="w-16 h-16 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                    >
                        <Delete className="w-6 h-6" />
                    </button>
                </div>

                {onCancel && (
                    <button onClick={onCancel} className="mt-8 text-sm text-slate-500 hover:text-white transition-colors">
                        Cancel
                    </button>
                )}
            </div>
        </div>
    );
};

export default PinLock;
