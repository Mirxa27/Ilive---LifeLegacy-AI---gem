
import React from 'react';
import { motion } from 'framer-motion';
import { Home, Undo2, Compass, Ghost } from 'lucide-react';
import Logo from './Logo';
import { Button } from './ui';

interface NotFoundProps {
  onReturn: () => void;
}

const NotFound: React.FC<NotFoundProps> = ({ onReturn }) => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center overflow-hidden relative">
      {/* Background Decorative Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-legacy-gold/5 rounded-full blur-[120px] pointer-events-none"></div>
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10"
      >
        <div className="mb-8 flex justify-center">
            <div className="relative">
                <Logo size="xl" animated={true} variant="icon" />
                <motion.div 
                    animate={{ 
                        opacity: [0, 1, 0],
                        scale: [1, 1.2, 1],
                    }}
                    transition={{ duration: 4, repeat: Infinity }}
                    className="absolute inset-0 flex items-center justify-center"
                >
                    <Ghost className="w-20 h-20 text-white/10" />
                </motion.div>
            </div>
        </div>

        <h1 className="text-8xl font-serif font-bold text-white mb-4 tracking-tighter">404</h1>
        <h2 className="text-2xl font-serif text-legacy-gold mb-6 italic">Memory Not Found</h2>
        
        <p className="text-slate-400 max-w-md mx-auto mb-12 leading-relaxed">
          The path you're following leads to a digital void. This part of your legacy hasn't been archived yet, or it has drifted beyond the temporal horizon.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button 
            onClick={onReturn}
            className="bg-white text-slate-950 hover:bg-legacy-gold hover:text-white px-8 h-14 rounded-2xl font-bold flex items-center gap-2 group"
          >
            <Home className="w-4 h-4" />
            Return to Vault
          </Button>
          <Button 
            variant="outline"
            onClick={() => window.history.back()}
            className="border-white/10 text-white hover:bg-white/5 px-8 h-14 rounded-2xl font-bold flex items-center gap-2"
          >
            <Undo2 className="w-4 h-4" />
            Go Back
          </Button>
        </div>
      </motion.div>

      {/* Floating Particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
                x: Math.random() * window.innerWidth, 
                y: Math.random() * window.innerHeight,
                opacity: Math.random() * 0.5
            }}
            animate={{ 
                y: [null, Math.random() * -100],
                opacity: [null, 0]
            }}
            transition={{ 
                duration: Math.random() * 10 + 5, 
                repeat: Infinity,
                ease: "linear"
            }}
            className="absolute w-1 h-1 bg-legacy-gold rounded-full"
          />
        ))}
      </div>
    </div>
  );
};

export default NotFound;
