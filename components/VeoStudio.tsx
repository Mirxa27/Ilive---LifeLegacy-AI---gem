
import React, { useState, useEffect } from 'react';
import { Video, Sparkles, Upload, Loader2, Play, ScanEye, Film, MonitorPlay, BookPlus, Key, Clapperboard, Wand2 } from 'lucide-react';
import { generateVeoVideo, analyzeVideo } from '../services/geminiService';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

declare var Toastify: any;

const INSPIRATION_PROMPTS = [
    "A cyberpunk city with neon rain at midnight",
    "A peaceful zen garden with falling cherry blossoms, 4k cinematic",
    "A futuristic car driving through a desert highway, drone shot",
    "Time-lapse of a flower blooming in a magical forest"
];

const VeoStudio: React.FC = () => {
    const [mode, setMode] = useState<'generate' | 'analyze'>('generate');
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
    const [loading, setLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState('');
    const [resultUri, setResultUri] = useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<{data: string, type: string} | null>(null);
    const [hasKey, setHasKey] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        checkKeyStatus();
    }, []);

    const checkKeyStatus = async () => {
        const selected = await window.aistudio?.hasSelectedApiKey();
        setHasKey(!!selected);
    };

    const handleSelectKey = async () => {
        await window.aistudio?.openSelectKey();
        const selected = await window.aistudio?.hasSelectedApiKey();
        setHasKey(!!selected);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (reader.result) {
                    setSelectedFile({
                        data: reader.result as string,
                        type: file.type
                    });
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAction = async () => {
        if (!hasKey && mode === 'generate') {
            await handleSelectKey();
            const selected = await window.aistudio?.hasSelectedApiKey();
            if(!selected) {
                 if (typeof Toastify !== 'undefined') Toastify({ text: "Authentication required for high-fidelity rendering", style: { background: "#f59e0b" } }).showToast();
                 return;
            }
        }

        setLoading(true);
        setResultUri(null); 
        setAnalysisResult(null);

        try {
            if (mode === 'generate') {
                const imageBytes = selectedFile?.type.startsWith('image') ? selectedFile.data.split(',')[1] : undefined;
                
                setLoadingStep('Allocating GPU Cluster...');
                await new Promise(r => setTimeout(r, 800));
                
                setLoadingStep('Synthesizing Frame Vectors...');
                const uri = await generateVeoVideo(prompt, aspectRatio, imageBytes);
                
                setLoadingStep('Finalizing Encoding...');
                await new Promise(r => setTimeout(r, 500));
                
                setResultUri(uri);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Temporal Sequence Archived!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'analyze') {
                if (!selectedFile) throw new Error("Upload source footage for archival analysis.");
                setLoadingStep('Decomposing Temporal Layers...');
                const base64Video = selectedFile.data.split(',')[1];
                const text = await analyzeVideo(base64Video, selectedFile.type, prompt);
                setAnalysisResult(text);
            }
        } catch (error: any) {
            console.error(error);
            if (typeof Toastify !== 'undefined') {
                 // Enhanced error display using the AIError message
                 Toastify({ 
                     text: error.message || "Synthesis failed. Check connection.", 
                     style: { background: "#ef4444" },
                     duration: 5000
                }).showToast();
            }
        } finally {
            setLoading(false);
            setLoadingStep('');
        }
    };

    const handleSaveToJournal = async () => {
        if (!resultUri) return;
        setSaving(true);
        try {
            const response = await fetch(resultUri);
            const blob = await response.blob();
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                await StorageService.Journal.add({ 
                    id: Date.now().toString(), 
                    title: "Motion Memory", 
                    content: prompt, 
                    date: new Date().toLocaleDateString(), 
                    media: { type: 'video', source: base64, mimeType: 'video/mp4' } 
                });
                if (typeof Toastify !== 'undefined') Toastify({ text: "Archived to Vault", style: { background: "#10b981" } }).showToast();
                setSaving(false);
            };
            reader.readAsDataURL(blob);
        } catch (e) {
            console.error("Failed to save video", e);
            setSaving(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12 animate-fade-in px-4">
            <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-6">
                <div>
                    <h2 className="text-4xl md:text-5xl font-black text-foreground font-serif flex items-center gap-4 tracking-tighter">
                         <div className="bg-blue-600 text-white p-2.5 md:p-3 rounded-[1.5rem] shadow-lg shadow-blue-500/30">
                             <Clapperboard className="w-7 h-7 md:w-8 md:h-8" />
                        </div>
                        Motion Studio
                    </h2>
                    <p className="text-muted-foreground mt-3 text-lg font-medium">Reanimate static memories into high-fidelity cinematic motion.</p>
                </div>
                 <div className="flex bg-muted/50 p-1.5 rounded-2xl border border-border w-full md:w-auto shadow-inner">
                    <button onClick={() => setMode('generate')} className={`flex-1 md:flex-none px-6 md:px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${mode === 'generate' ? 'bg-background shadow-md text-foreground scale-105' : 'text-muted-foreground hover:text-foreground'}`}>Generate</button>
                    <button onClick={() => setMode('analyze')} className={`flex-1 md:flex-none px-6 md:px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${mode === 'analyze' ? 'bg-background shadow-md text-foreground scale-105' : 'text-muted-foreground hover:text-foreground'}`}>Analyze</button>
                </div>
            </header>

            {!hasKey && mode === 'generate' && (
                <div className="mb-8 p-6 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-4 animate-slide-up">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg">
                            <Key className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-blue-900 dark:text-blue-200 text-lg">Unlock Premium Rendering</h4>
                            <p className="text-sm text-blue-700 dark:text-blue-400">Cinematic generation requires a verified compute key.</p>
                        </div>
                    </div>
                    <button onClick={handleSelectKey} className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-4 rounded-xl transition-all shadow-md active:scale-95">
                        Authenticate Key
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Controls */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-card p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-soft border border-border">
                        <label className="block text-xs font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">
                            {mode === 'generate' ? 'Reference (Optional)' : 'Source Footage'}
                        </label>
                        <div className="relative group rounded-[1.5rem] md:rounded-[2rem] overflow-hidden bg-muted/30 border-2 border-dashed border-border aspect-video flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-all">
                            <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept={mode === 'generate' ? "image/*" : "video/*"} />
                            {selectedFile ? (
                                <div className="relative w-full h-full group">
                                    {selectedFile.type.startsWith('image') ? <img src={selectedFile.data} className="w-full h-full object-cover" /> : <div className="flex flex-col items-center justify-center h-full text-blue-500"><Film className="w-12 h-12 mb-2" /><p className="text-xs font-bold uppercase tracking-widest">Footage Loaded</p></div>}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <p className="text-white font-bold text-xs uppercase tracking-widest">Click to Change</p>
                                    </div>
                                    <div className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white cursor-pointer z-20 hover:bg-red-500 transition-colors" onClick={(e) => { e.preventDefault(); setSelectedFile(null); }}>
                                        <div className="w-4 h-4 flex items-center justify-center font-black">X</div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center text-muted-foreground group-hover:text-primary transition-colors">
                                    <Upload className="w-10 h-10 mx-auto mb-3 opacity-50" />
                                    <span className="text-xs font-bold uppercase tracking-wider block">Upload Input</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-card p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-soft border border-border">
                        <label className="block text-xs font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">Director's Prompt</label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-muted/30 border border-border rounded-3xl p-6 h-40 focus:ring-4 focus:ring-primary/10 outline-none resize-none mb-4 font-serif italic text-lg leading-relaxed placeholder:text-muted-foreground/50 transition-all"
                            placeholder={mode === 'generate' ? "Describe the motion: 'A futuristic city breathing at sunset...'" : "Describe what to extract: 'Summarize the key events...'"}
                        />
                        
                        {/* Chips */}
                        {mode === 'generate' && !prompt && (
                            <div className="flex flex-wrap gap-2 mb-6">
                                {INSPIRATION_PROMPTS.map((p, i) => (
                                    <button key={i} onClick={() => setPrompt(p)} className="text-[10px] bg-muted/50 hover:bg-primary/10 hover:text-primary text-muted-foreground px-3 py-1.5 rounded-lg transition-colors text-left truncate max-w-full border border-transparent hover:border-primary/20">
                                        "{p}"
                                    </button>
                                ))}
                            </div>
                        )}
                        
                        {mode === 'generate' && (
                             <div className="mb-8">
                                <label className="block text-xs font-black text-muted-foreground uppercase mb-3 tracking-[0.2em]">Frame Ratio</label>
                                <div className="flex gap-3">
                                    <button onClick={() => setAspectRatio('16:9')} className={`flex-1 py-3 rounded-2xl text-xs font-bold border-2 transition-all ${aspectRatio === '16:9' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/30'}`}>16:9 Landscape</button>
                                    <button onClick={() => setAspectRatio('9:16')} className={`flex-1 py-3 rounded-2xl text-xs font-bold border-2 transition-all ${aspectRatio === '9:16' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/30'}`}>9:16 Portrait</button>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode === 'analyze' && !selectedFile)}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-black py-5 rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 disabled:opacity-50 transition-all active:scale-95 text-sm uppercase tracking-widest"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : mode === 'analyze' ? <ScanEye className="w-5 h-5" /> : <Wand2 className="w-5 h-5" />}
                            {loading ? 'Processing...' : mode === 'analyze' ? 'Initiate Scan' : 'Generate Sequence'}
                        </button>
                    </div>
                </div>

                {/* Preview */}
                <div className={`lg:col-span-8 bg-black rounded-[2rem] md:rounded-[3rem] overflow-hidden flex items-center justify-center min-h-[300px] md:min-h-[500px] border-4 border-slate-900 relative shadow-2xl ${analysisResult ? 'bg-card' : ''}`}>
                    <AnimatePresence>
                        {loading && (
                            <motion.div 
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center text-white z-20"
                            >
                                <div className="relative mb-8">
                                    <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
                                    <Loader2 className="w-20 h-20 animate-spin text-blue-500 relative z-10" />
                                </div>
                                <p className="font-black text-2xl font-serif tracking-tight mb-2">Rendering Reality</p>
                                <p className="text-xs text-blue-400 font-mono uppercase tracking-widest animate-pulse">{loadingStep}</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    
                    {analysisResult ? (
                         <div className="w-full h-full p-6 md:p-10 overflow-y-auto scrollbar-hide bg-card">
                            <h3 className="font-bold text-2xl mb-6 flex items-center gap-3 border-b border-border pb-6"><ScanEye className="w-6 h-6 text-blue-600" /> Temporal Scan Report</h3>
                            <div className="prose prose-lg prose-slate dark:prose-invert max-w-none">
                                <p className="whitespace-pre-wrap text-muted-foreground leading-loose font-serif">{analysisResult}</p>
                            </div>
                        </div>
                    ) : resultUri ? (
                        <div className="w-full h-full flex flex-col bg-black">
                            <video src={resultUri} controls autoPlay loop className="flex-1 w-full h-full object-contain" />
                            <div className="bg-slate-950 p-6 flex justify-between items-center border-t border-white/10 flex-wrap gap-4">
                                <span className="text-white/50 text-xs font-black uppercase tracking-widest">Veo 3.1 Output</span>
                                <div className="flex gap-4 w-full sm:w-auto">
                                    <a href={resultUri} download="legacy_motion.mp4" className="bg-white/10 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-white/20 transition-all flex-1 justify-center"><MonitorPlay className="w-4 h-4" /> Export MP4</a>
                                    <button onClick={handleSaveToJournal} disabled={saving} className="bg-white text-black px-8 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-legacy-gold hover:text-white transition-all shadow-lg flex-1 justify-center">
                                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookPlus className="w-4 h-4" />} 
                                        Vault
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-slate-700">
                            <div className="w-24 h-24 md:w-32 md:h-32 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/5">
                                <Clapperboard className="w-12 h-12 md:w-16 md:h-16 opacity-50" />
                            </div>
                            <p className="font-black uppercase tracking-[0.3em] text-xs md:text-sm text-slate-500">Visual Output Buffer Empty</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VeoStudio;
