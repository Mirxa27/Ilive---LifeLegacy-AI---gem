
import React from 'react';
import { motion } from 'framer-motion';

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
  const gradientId = `brandGradient-${uniqueId.replace(/:/g, '')}`;

  const dims = {
    xs: { w: 'w-6', h: 'h-6', text: 'text-xs', core: 12, stroke: 1.5 },
    sm: { w: 'w-8', h: 'h-8', text: 'text-sm', core: 14, stroke: 2 },
    md: { w: 'w-10', h: 'h-10', text: 'text-xl', core: 18, stroke: 2.5 },
    lg: { w: 'w-16', h: 'h-16', text: 'text-3xl', core: 24, stroke: 3 },
    xl: { w: 'w-24', h: 'h-24', text: 'text-5xl', core: 32, stroke: 4 },
    '2xl': { w: 'w-40', h: 'h-40', text: 'text-7xl', core: 48, stroke: 6 }
  }[size];

  const Symbol = () => (
    <div className={`relative flex items-center justify-center ${dims.w} ${dims.h} ${className}`}>
      {/* Background Glow */}
      {animated && (
        <motion.div 
          initial={{ scale: 0.8, opacity: 0.3 }}
          animate={{ scale: [0.8, 1.1, 0.8], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 bg-legacy-gold/20 rounded-full blur-2xl"
        />
      )}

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
          
          <filter id="glow">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Shimmering Neural Ring */}
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          stroke={`url(#${gradientId})`}
          strokeWidth={dims.stroke}
          strokeLinecap="round"
          strokeDasharray="1, 15"
          animate={animated ? { rotate: 360 } : {}}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        />

        {/* Fluid Consciousness Orbs */}
        <motion.path
          d="M50 20 C70 20 80 40 80 50 C80 60 70 80 50 80 C30 80 20 60 20 50 C20 40 30 20 50 20"
          stroke={`url(#${gradientId})`}
          strokeWidth={dims.stroke * 0.5}
          strokeOpacity="0.4"
          animate={animated ? { 
            d: [
              "M50 20 C70 20 80 40 80 50 C80 60 70 80 50 80 C30 80 20 60 20 50 C20 40 30 20 50 20",
              "M50 25 C65 25 75 40 75 50 C75 60 65 75 50 75 C35 75 25 60 25 50 C25 40 35 25 50 25",
              "M50 20 C70 20 80 40 80 50 C80 60 70 80 50 80 C30 80 20 60 20 50 C20 40 30 20 50 20"
            ]
          } : {}}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Central Essence Pulse */}
        <motion.circle
          cx="50"
          cy="50"
          r={dims.core}
          fill={`url(#${gradientId})`}
          animate={animated ? { 
            scale: [1, 1.05, 1],
            opacity: [0.9, 1, 0.9]
          } : {}}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          style={{ filter: 'url(#glow)' }}
        />

        {/* The Signature "i" */}
        <text 
          x="50" 
          y="50" 
          dy=".35em" 
          textAnchor="middle" 
          className="font-serif font-bold italic fill-white"
          style={{ fontSize: dims.core * 1.4 }}
        >
          i
        </text>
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
      <div className={`flex items-center justify-center ${className}`}>
         <Symbol />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Symbol />
      <span className={`font-serif font-bold tracking-tight text-foreground leading-none ${dims.text}`}>
        Ilive
      </span>
    </div>
  );
};

export default Logo;
