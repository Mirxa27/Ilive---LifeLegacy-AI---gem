import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  className?: string;
  showText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ size = 'md', animated = true, className = '', showText = false }) => {
  // Dimensions based on size prop
  const dims = {
    sm: { w: 'w-8', h: 'h-8', text: 'text-sm', core: 'w-4 h-4' },
    md: { w: 'w-10', h: 'h-10', text: 'text-base', core: 'w-5 h-5' },
    lg: { w: 'w-24', h: 'h-24', text: 'text-3xl', core: 'w-12 h-12' },
    xl: { w: 'w-48', h: 'h-48', text: 'text-6xl', core: 'w-24 h-24' }
  }[size];

  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className={`relative flex items-center justify-center ${dims.w} ${dims.h} ${animated && size !== 'sm' ? 'animate-float' : ''}`}>
        
        {/* Outer Aura - Gold Glow */}
        {(size === 'lg' || size === 'xl') && (
          <div className={`absolute inset-0 bg-legacy-gold rounded-full blur-3xl opacity-10 ${animated ? 'animate-pulse-slow' : ''}`}></div>
        )}

        {/* Outer Orbital Ring (Data Stream) */}
        <svg 
          className={`absolute inset-0 w-full h-full text-legacy-gold ${animated ? 'animate-spin-slow' : ''}`} 
          viewBox="0 0 100 100" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Dashed Ring */}
          <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" opacity="0.4" />
          
          {/* Orbital Nodes */}
          <circle cx="50" cy="2" r="2" fill="#d4af37" className={animated ? 'animate-pulse' : ''} />
          <circle cx="50" cy="98" r="1.5" fill="#f3e5ab" opacity="0.6" />
          <circle cx="98" cy="50" r="1" fill="#b08d26" opacity="0.4" />
        </svg>

        {/* Inner Orbital Ring (Reverse) */}
        {(size !== 'sm') && (
          <svg 
            className={`absolute inset-0 w-full h-full text-slate-500 ${animated ? 'animate-spin-reverse-slow' : ''} scale-75 opacity-30`} 
            viewBox="0 0 100 100" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="0.5" strokeDasharray="10 15" />
          </svg>
        )}

        {/* Central Core (The Soul) */}
        <div className={`relative z-10 bg-gradient-to-br from-legacy-gold via-amber-600 to-amber-800 rounded-full flex items-center justify-center shadow-lg overflow-hidden border border-white/10 ${dims.core}`}>
           {/* Gloss Effect */}
           <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-b from-white to-transparent opacity-30 transform -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full"></div>
           
           {/* Letter Mark */}
           <span className={`font-serif italic font-bold text-white tracking-tighter ${dims.text} drop-shadow-md`}>
             I
           </span>
        </div>
      </div>
      
      {showText && (
        <div className="text-center">
            <h1 className="text-2xl font-bold font-serif text-slate-900 tracking-wide">Ilive</h1>
        </div>
      )}
    </div>
  );
};

export default Logo;