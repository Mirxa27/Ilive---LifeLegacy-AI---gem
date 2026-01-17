
import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Eye, FileText, ArrowLeft, Globe, Database, Scale } from 'lucide-react';
import { Button } from './ui';

interface LegalPageProps {
  type: 'privacy' | 'terms';
  onBack: () => void;
}

const LegalPage: React.FC<LegalPageProps> = ({ type, onBack }) => {
  const content = type === 'privacy' ? {
    title: 'Privacy Manifest',
    subtitle: 'Your Consciousness, Your Control.',
    sections: [
      {
        icon: Lock,
        title: 'Zero-Knowledge Persistence',
        body: 'Ilive is architected on a "Local First" philosophy. Your sensory data, voice fingerprints, and narrative memories are encrypted and stored exclusively in your device\'s local environment (IndexedDB/LocalStorage). We do not possess a central database of your "Digital Soul".'
      },
      {
        icon: Eye,
        title: 'Transparency in Synthesis',
        body: 'When you interact with our neural synthesis tools, data is processed in temporary memory buffers to generate responses. These buffers are cleared immediately upon session termination. We do not use your private archives to train global models.'
      },
      {
        icon: Database,
        title: 'The Data Vault',
        body: 'You retain the absolute right to export, modify, or terminate your digital legacy at any time. Terminating your vault performs a cryptographic wipe of all local data blocks associated with your identity.'
      }
    ]
  } : {
    title: 'Terms of Continuity',
    subtitle: 'The legal framework for your digital eternity.',
    sections: [
      {
        icon: Scale,
        title: 'Identity Ownership',
        body: 'You own 100% of the content created, uploaded, or synthesized within Ilive. We act solely as the operating system for your legacy, providing the tools but claiming no rights to your likeness or story.'
      },
      {
        icon: Globe,
        title: 'Succession Protocol',
        body: 'Users are responsible for setting up their own Continuity Plans. Ilive provides the "Executor Access" mechanism, but the delivery of your legacy to heirs is dependent on the validity of the contact information you provide.'
      },
      {
        icon: Shield,
        title: 'Platform Ethics',
        body: 'Users agree not to use the Voice Studio or Motion Legacy features to synthesize the likeness of individuals without their express consent. Ilive is a tool for legacy preservation, not impersonation.'
      }
    ]
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-legacy-gold/30">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
            <div className="max-w-4xl mx-auto px-6 h-20 flex items-center justify-between">
                <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors group">
                    <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    <span className="text-sm font-bold uppercase tracking-widest">Return</span>
                </button>
                <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-legacy-gold" />
                    <span className="text-xs font-bold uppercase tracking-[0.3em] text-slate-500">Legal Documentation</span>
                </div>
            </div>
        </header>

        <main className="max-w-3xl mx-auto px-6 py-20">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-16"
            >
                <h1 className="text-5xl md:text-7xl font-serif font-bold mb-4">{content.title}</h1>
                <p className="text-xl text-slate-400 font-light italic">"{content.subtitle}"</p>
                <div className="mt-8 flex items-center gap-4 text-[10px] uppercase font-bold tracking-widest text-slate-500">
                    <span>Effective: January 2025</span>
                    <span className="w-1 h-1 bg-slate-800 rounded-full"></span>
                    <span>Version 1.0.4</span>
                </div>
            </motion.div>

            <div className="space-y-12">
                {content.sections.map((section, i) => (
                    <motion.section 
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1 }}
                        className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 relative group overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                            <section.icon className="w-32 h-32" />
                        </div>
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-10 h-10 rounded-xl bg-legacy-gold/10 flex items-center justify-center text-legacy-gold">
                                <section.icon className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white">{section.title}</h3>
                        </div>
                        <p className="text-slate-400 leading-relaxed font-light text-lg">
                            {section.body}
                        </p>
                    </motion.section>
                ))}
            </div>

            <footer className="mt-24 pt-12 border-t border-white/5 text-center">
                <p className="text-slate-500 text-sm mb-8">
                    Questions regarding your digital rights? Contact the Ethics Board at <span className="text-legacy-gold underline cursor-pointer">legal@ilive.ai</span>
                </p>
                <Button onClick={onBack} className="bg-white text-slate-950 font-bold px-10 h-14 rounded-2xl hover:bg-legacy-gold hover:text-white transition-all">
                    I Understand
                </Button>
            </footer>
        </main>
    </div>
  );
};

export default LegalPage;
