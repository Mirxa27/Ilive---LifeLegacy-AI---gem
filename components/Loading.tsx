import React from 'react';
import { Loader2 } from 'lucide-react';
import Logo from './Logo';

const Loading: React.FC<{ text?: string }> = ({ text = "Loading..." }) => {
    return (
        <div className="h-full w-full flex flex-col items-center justify-center min-h-[50vh] animate-fade-in">
            <div className="relative mb-6">
                <Logo size="md" animated={true} />
            </div>
            <div className="flex items-center gap-2 text-slate-400 text-sm font-medium uppercase tracking-widest">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{text}</span>
            </div>
        </div>
    );
};

export default Loading;
