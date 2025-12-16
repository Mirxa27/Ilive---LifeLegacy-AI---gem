import React from 'react';

interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  variant?: 'default' | 'icon' | 'text-only';
  animated?: boolean;
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  variant = 'default', 
  animated = true, 
  className = '' 
}) => {
  const uniqueId = React.useId();
  const gradientId = `goldGradient-${uniqueId.replace(/:/g, '')}`;

  const dims = {
    xs: { w: 'w-6', h: 'h-6', text: 'text-xs', core: 'w-3 h-3', stroke: 1 },
    sm: { w: 'w-8', h: 'h-8', text: 'text-sm', core: 'w-4 h-4', stroke: 1.5 },
    md: { w: 'w-10', h: 'h-10', text: 'text-xl', core: 'w-5 h-5', stroke: 2 },
    lg: { w: 'w-16', h: 'h-16', text: 'text-3xl', core: 'w-8 h-8', stroke: 2.5 },
    xl: { w: 'w-24', h: 'h-24', text: 'text-5xl', core: 'w-12 h-12', stroke: 3 },
    '2xl': { w: 'w-40', h: 'h-40', text: 'text-7xl', core: 'w-20 h-20', stroke: 4 }
  }[size];

  // The geometric symbol
  const Symbol = () => (
    <div className={`relative flex items-center justify-center ${dims.w} ${dims.h} ${animated && variant !== 'icon' ? 'animate-float' : ''}`}>
      
      {/* Glow Effect (Behind) */}
      <div className={`absolute inset-0 bg-legacy-gold/20 rounded-full blur-xl ${animated ? 'animate-pulse-slow' : ''}`}></div>

      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F9F1D8" />
            <stop offset="50%" stopColor="#B4941F" />
            <stop offset="100%" stopColor="#A18420" />
          </linearGradient>
        </defs>

        {/* Outer Ring - The Digital Eternity */}
        <path 
          d="M50 5 A45 45 0 0 1 95 50" 
          stroke={`url(#${gradientId})`} 
          strokeWidth={dims.stroke} 
          strokeLinecap="round"
          className={`origin-center ${animated ? 'animate-spin-slow' : ''}`}
          strokeDasharray="10 10"
        />
        <path 
          d="M50 95 A45 45 0 0 1 5 50" 
          stroke={`url(#${gradientId})`} 
          strokeWidth={dims.stroke} 
          strokeLinecap="round"
          className={`origin-center ${animated ? 'animate-spin-slow' : ''}`}
          strokeDasharray="10 10"
        />

        {/* Inner Ring - The Biological Life (Reverse Spin) */}
        <circle 
          cx="50" 
          cy="50" 
          r="30" 
          stroke="currentColor" 
          strokeWidth={dims.stroke * 0.5} 
          className={`text-slate-400/50 origin-center ${animated ? 'animate-spin-reverse-slow' : ''}`}
          strokeDasharray="4 6"
        />

        {/* Central Core - The 'I' / Soul */}
        <circle cx="50" cy="50" r="18" fill={`url(#${gradientId})`} className="shadow-lg" />
        <text 
          x="50" 
          y="50" 
          dy=".35em" 
          textAnchor="middle" 
          className="font-serif font-bold italic fill-white text-[28px]"
        >
          I
        </text>
        
        {/* Shine on Core */}
        <path d="M50 35 Q60 35 62 45" stroke="white" strokeWidth="1" strokeOpacity="0.6" fill="none" />
      </svg>
    </div>
  );

  if (variant === 'text-only') {
    return (
      <span className={`font-serif font-bold tracking-tight text-foreground ${dims.text} ${className}`}>
        Ilive
      </span>
    );
  }

  if (variant === 'icon') {
    return (
      <div className={`bg-gradient-to-br from-slate-900 to-black rounded-2xl shadow-xl border border-white/10 flex items-center justify-center p-3 ${className}`}>
         <Symbol />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Symbol />
      <div className="flex flex-col">
        <span className={`font-serif font-bold tracking-tight text-foreground leading-none ${dims.text}`}>
          Ilive
        </span>
      </div>
    </div>
  );
};

export default Logo;