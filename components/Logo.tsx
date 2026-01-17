
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import StorageService from '../services/storageService';

interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  variant?: 'default' | 'icon';
  animated?: boolean;
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  variant = 'default', 
  animated = true, 
  className = '' 
}) => {
  const [aiLogo, setAiLogo] = useState<string | null>(null);
  const uniqueId = React.useId();
  const gradientId = `brandGradient-${uniqueId.replace(/:/g, '')}`;

  useEffect(() => {
    const updateLogo = () => {
        const logo = StorageService.AppIdentity.getLogo();
        setAiLogo(logo);
    };
    
    updateLogo();
    window.addEventListener('storage', updateLogo);
    window.addEventListener('app-logo-updated', updateLogo);
    
    return () => {
        window.removeEventListener('storage', updateLogo);
        window.removeEventListener('app-logo-updated', updateLogo);
    };
  }, []);

  const dims = {
    xs: { w: 'w-6', h: 'h-6', core: 10, stroke: 1 },
    sm: { w: 'w-10', h: 'h-10', core: 14, stroke: 2 },
    md: { w: 'w-12', h: 'h-12', core: 18, stroke: 2.5 },
    lg: { w: 'w-20', h: 'h-20', core: 32, stroke: 4 },
    xl: { w: 'w-32', h: 'h-32', core: 48, stroke: 6 },
    '2xl': { w: 'w-56', h: 'h-56', core: 72, stroke: 8 }
  }[size];

  const Symbol = () => {
    if (aiLogo) {
      return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`relative flex items-center justify-center overflow-hidden rounded-2xl shadow-xl ${dims.w} ${dims.h} ${className}`}
        >
            <img src={aiLogo} alt="Ilive Logo" className="w-full h-full object-cover" />
            {animated && (
                <motion.div 
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ repeat: Infinity, duration: 4, ease: 'linear' }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none"
                />
            )}
            <div className="absolute inset-0 border border-white/10 rounded-2xl pointer-events-none"></div>
        </motion.div>
      );
    }

    return (
        <div className={`relative flex items-center justify-center ${dims.w} ${dims.h} ${className}`}>
        {animated && (
            <motion.div 
            initial={{ scale: 0.8, opacity: 0.1 }}
            animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.1, 0.3, 0.1] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 bg-legacy-gold/40 rounded-full blur-3xl"
            />
        )}

        <svg 
            viewBox="0 0 100 100" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full relative z-10 drop-shadow-[0_0_15px_rgba(180,148,31,0.4)]"
        >
            <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F9F1D8" />
                <stop offset="50%" stopColor="#B4941F" />
                <stop offset="100%" stopColor="#A18420" />
            </linearGradient>
            
            <filter id="neural-glow">
                <feGaussianBlur stdDeviation="2" result="blur"/>
                <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
            </defs>

            <motion.circle
                cx="50" cy="50" r="45"
                stroke={`url(#${gradientId})`}
                strokeWidth={dims.stroke * 0.5}
                strokeOpacity="0.15"
            />

            <motion.circle
                cx="50" cy="50" r="40"
                stroke={`url(#${gradientId})`}
                strokeWidth={dims.stroke}
                strokeLinecap="round"
                strokeDasharray="4, 16"
                animate={animated ? { rotate: 360 } : {}}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            />

            <motion.path
                d="M50 25 C70 25 75 45 75 50 C75 55 70 75 50 75 C30 75 25 55 25 50 C25 45 30 25 50 25"
                stroke={`url(#${gradientId})`}
                strokeWidth={dims.stroke * 0.8}
                strokeOpacity="0.4"
                animate={animated ? { 
                    d: [
                    "M50 25 C70 25 75 45 75 50 C75 55 70 75 50 75 C30 75 25 55 25 50 C25 45 30 25 50 25",
                    "M50 30 C60 30 70 42 70 50 C70 58 60 70 50 70 C40 70 30 58 30 50 C30 42 40 30 50 30",
                    "M50 25 C70 25 75 45 75 50 C75 55 70 75 50 75 C30 75 25 55 25 50 C25 45 30 25 50 25"
                    ]
                } : {}}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />

            <motion.circle
                cx="50" cy="50" r={dims.core * 0.8}
                fill={`url(#${gradientId})`}
                animate={animated ? { 
                    scale: [1, 1.08, 1],
                    opacity: [0.85, 1, 0.85]
                } : {}}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                style={{ filter: 'url(#neural-glow)' }}
            />
        </svg>
        </div>
    );
  };

  return <Symbol />;
};

export default Logo;
