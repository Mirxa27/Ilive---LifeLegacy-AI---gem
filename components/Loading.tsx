
import React from 'react';
import { Loader2 } from 'lucide-react';
import Logo from './Logo';

const Loading: React.FC<{ text?: string }> = ({ text = "Synchronizing consciousness..." }) => {
    return (
        <div className="h-full w-full flex flex-col items-center justify-center min-h-[50vh] animate-fade-in">
            <div className="relative mb-12">
                <Logo size="xl" animated={true} />
            </div>
            <div className="flex flex-col items-center gap-4">
                <div className="flex gap-2">
                    <div className="w-2 h-2 bg-legacy-gold rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-legacy-gold rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-legacy-gold rounded-full animate-bounce delay-150"></div>
                </div>
                <span className="text-slate-400 text-xs font-bold uppercase tracking-[0.3em]">{text}</span>
            </div>
        </div>
    );
};

export default Loading;
