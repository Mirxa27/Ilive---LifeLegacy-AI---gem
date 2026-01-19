
import React, { useState, useEffect } from 'react';
import { ImageIcon, Wand2, RefreshCw, Loader2, Download, Maximize2, ScanEye, Settings2, Upload, Sparkles, BookPlus, Key, Image as ImageIconLucide, History, ArrowRight, Palette } from 'lucide-react';
import { generateLegacyImage, editLegacyImage, analyzeImage } from '../services/geminiService';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

declare var Toastify: any;

const INSPIRATION_PROMPTS = [
    "A hyper-realistic oil painting of my childhood home in 1990",
    "A futuristic solarpunk version of New York City, golden hour",
    "Restored vintage photograph, remove scratches, enhance clarity",
    "A dreamlike watercolor memory of a beach at sunset"
];

const ImageStudio: React.FC = () => {
    const [mode, setMode] = useState<'create' | 'edit' | 'analyze'>('create');
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const [resultImage, setResultImage] = useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [sourceImage, setSourceImage] = useState<string | null>(null);
    const [quality, setQuality] = useState<'standard' | 'high'>('standard');
    const [aspectRatio, setAspectRatio] = useState<"1:1" | "3:4" | "4:3" | "16:9" | "9:16">("1:1");
    const [hasKey, setHasKey] = useState(false);
    const [recentImages, setRecentImages] = useState<JournalEntry[]>([]);

    useEffect(() => {
        checkKeyStatus();
        loadRecentImages();
    }, []);

    const checkKeyStatus = async () => {
        const selected = await window.aistudio?.hasSelectedApiKey();
        setHasKey(!!selected);
    };

    const loadRecentImages = async () => {
        const entries = StorageService.Journal.getAll()
            .filter(e => e.media?.type === 'image')
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .slice(0, 6);
        
        // Hydrate potentially heavy images
        const hydrated = await Promise.all(entries.map(e => StorageService.Journal.hydrateMedia(e)));
        setRecentImages(hydrated);
    };

    const handleSelectKey = async () => {
        await window.aistudio?.openSelectKey();
        const selected = await window.aistudio?.hasSelectedApiKey();
        setHasKey(!!selected);
    };

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSourceImage(reader.result as string);
                if (mode === 'create') setMode('edit');
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAction = async () => {
        if (!hasKey && quality === 'high' && mode === 'create') {
            await handleSelectKey();
            const selected = await window.aistudio?.hasSelectedApiKey();
            if(!selected) return;
        }

        setLoading(true);
        setAnalysisResult(null);
        try {
            if (mode === 'create') {
                if (!prompt) throw new Error("Please enter a visual description.");
                const img = await generateLegacyImage(prompt, quality, aspectRatio);
                setResultImage(img);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Visual Memory Created!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'edit') {
                if (!sourceImage) throw new Error("Upload an image to transform.");
                const base64 = sourceImage.split(',')[1];
                const img = await editLegacyImage(base64, prompt);
                setResultImage(img);
            } else if (mode === 'analyze') {
                if (!sourceImage) throw new Error("Upload an image to analyze.");
                const base64 = sourceImage.split(',')[1];
                const text = await analyzeImage(base64, prompt || "Analyze this image in detail.");
                setAnalysisResult(text);
            }
        } catch (e: any) {
            console.error(e);
            if (typeof Toastify !== 'undefined') {
                Toastify({ 
                    text: e.message || "Operation failed", 
                    style: { background: "#ef4444" },
                    duration: 5000 
                }).showToast();
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if(!resultImage) return;
        await StorageService.Journal.add({ 
            id: Date.now().toString(), 
            title: mode === 'create' ? "Generated Visual" : "Restored Memory", 
            content: prompt || "Visual restoration.", 
            date: new Date().toLocaleDateString(), 
            media: { type: 'image', source: resultImage, mimeType: 'image/png' },
            timestamp: Date.now()
        });
        if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Vault", style: { background: "#10b981" } }).showToast();
        loadRecentImages();
    };

    return (
        <div className="max-w-7xl mx-auto pb-20 animate-fade-in px-4">
             <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-6">
                <div>
                    <h2 className="text-4xl md:text-5xl font-black text-foreground font-serif flex items-center gap-4 tracking-tighter">
                        <div className="bg-amber-500 text-white p-3 rounded-[1.5rem] shadow-lg shadow-amber-500/30">
                             <ImageIconLucide className="w-8 h-8" />
                        </div>
                        Visual Studio
                    </h2>
                    <p className="text-muted-foreground mt-3 text-lg font-medium">Bring your imagination and archives to high-definition reality.</p>
                </div>
                <div className="flex bg-muted/50 p-1.5 rounded-2xl border border-border shadow-inner w-full md:w-auto overflow-x-auto">
                    {(['create', 'edit', 'analyze'] as const).map((m) => (
                        <button key={m} onClick={() => setMode(m)} className={`flex-1 md:flex-none px-6 md:px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${mode === m ? 'bg-background shadow-lg text-foreground scale-105' : 'text-muted-foreground hover:text-foreground'}`}>{m}</button>
                    ))}
                </div>
            </header>

            {!hasKey && quality === 'high' && mode === 'create' && (
                <div className="mb-8 p-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-[2rem] flex flex-col sm:flex-row items-center justify-between gap-4 animate-slide-up">
                    <div className="flex items-center gap-4">
                        <div className="bg-amber-600 text-white p-3 rounded-2xl shadow-lg"><Key className="w-6 h-6" /></div>
                        <div>
                            <h4 className="font-bold text-amber-900 dark:text-amber-200 text-lg">Unlock Ultra-HD Generation</h4>
                            <p className="text-sm text-amber-700 dark:text-amber-400">High-definition generation requires a valid service key.</p>
                        </div>
                    </div>
                    <button onClick={handleSelectKey} className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white font-bold px-8 py-4 rounded-xl shadow-md transition-all active:scale-95">Authenticate</button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left Panel: Controls */}
                <div className="lg:col-span-4 space-y-6">
                    {(mode === 'edit' || mode === 'analyze') && (
                        <div className="bg-card p-8 rounded-[2.5rem] border border-border shadow-soft">
                             <label className="block text-xs font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">Source Material</label>
                             <div className="relative group rounded-[2rem] overflow-hidden bg-muted/50 border-2 border-dashed border-border aspect-square flex items-center justify-center cursor-pointer hover:border-primary transition-all">
                                {sourceImage ? <img src={sourceImage} className="w-full h-full object-cover" /> : <div className="text-center p-6 text-muted-foreground"><Upload className="w-12 h-12 mx-auto mb-4 opacity-50" /><span className="text-xs font-bold uppercase tracking-widest block">Upload Photo</span></div>}
                                <input type="file" onChange={handleUpload} className="absolute inset-0 opacity-0 cursor-pointer z-20" accept="image/*" />
                                {sourceImage && (
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <p className="text-white font-bold text-xs uppercase tracking-widest">Click to Change</p>
                                    </div>
                                )}
                             </div>
                        </div>
                    )}

                    <div className="bg-card p-8 rounded-[2.5rem] border border-border shadow-soft">
                        <label className="block text-xs font-black text-muted-foreground uppercase mb-4 tracking-[0.2em]">
                            {mode === 'create' ? 'Visual Prompt' : mode === 'edit' ? 'Transformation Rules' : 'Analysis Focus'}
                        </label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-muted/30 border border-border rounded-3xl p-6 h-40 focus:ring-4 focus:ring-primary/10 outline-none resize-none mb-6 text-foreground placeholder:text-muted-foreground/50 transition-all font-serif italic text-lg leading-relaxed"
                            placeholder={mode === 'create' ? "A digital oil painting of a family picnic in the 1920s..." : "Adjust lighting and add a soft sepia filter..."}
                        />

                        {/* Chips */}
                        {mode === 'create' && !prompt && (
                            <div className="flex flex-wrap gap-2 mb-8">
                                {INSPIRATION_PROMPTS.map((p, i) => (
                                    <button key={i} onClick={() => setPrompt(p)} className="text-[10px] bg-muted/50 hover:bg-primary/10 hover:text-primary text-muted-foreground px-3 py-2 rounded-lg transition-colors text-left truncate max-w-full font-medium border border-transparent hover:border-primary/20">
                                        "{p}"
                                    </button>
                                ))}
                            </div>
                        )}

                        {mode === 'create' && (
                            <div className="space-y-6 mb-8">
                                <div>
                                    <label className="block text-xs font-black text-muted-foreground uppercase mb-3 tracking-[0.2em]">Fidelity</label>
                                    <div className="flex gap-2">
                                        <button onClick={() => setQuality('standard')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border-2 ${quality === 'standard' ? 'border-primary bg-primary/5 text-primary' : 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted'}`}>Standard</button>
                                        <button onClick={() => setQuality('high')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border-2 ${quality === 'high' ? 'border-amber-500 bg-amber-500/5 text-amber-600' : 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted'}`}>HD (Pro)</button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-muted-foreground uppercase mb-3 tracking-[0.2em]">Aspect Ratio</label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {(['1:1', '3:4', '4:3', '16:9', '9:16'] as const).map(ratio => (
                                            <button key={ratio} onClick={() => setAspectRatio(ratio)} className={`py-2 rounded-lg border text-[9px] font-bold transition-all ${aspectRatio === ratio ? 'bg-background border-primary text-primary shadow-sm' : 'bg-muted/30 border-transparent text-muted-foreground hover:border-border'}`}>{ratio}</button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode !== 'create' && !sourceImage)}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-black py-5 rounded-2xl shadow-xl shadow-primary/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-95 text-sm uppercase tracking-widest"
                        >
                            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : mode === 'analyze' ? <ScanEye className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                            {mode === 'create' ? 'Generate' : mode === 'edit' ? 'Transform' : 'Analyze'}
                        </button>
                    </div>
                </div>

                {/* Right Panel: Output & Gallery */}
                <div className="lg:col-span-8 space-y-8">
                    <div className="bg-black/95 rounded-[3rem] border-4 border-slate-900 shadow-2xl flex items-center justify-center min-h-[300px] md:min-h-[600px] relative overflow-hidden">
                         {loading && (
                             <div className="absolute inset-0 bg-black/80 backdrop-blur-xl z-20 flex flex-col items-center justify-center animate-fade-in text-white">
                                 <div className="relative mb-8">
                                    <div className="absolute inset-0 bg-amber-500/20 blur-2xl rounded-full animate-pulse"></div>
                                    <Loader2 className="w-20 h-20 text-amber-500 animate-spin relative z-10" />
                                 </div>
                                 <p className="font-black text-3xl font-serif tracking-tight mb-2">Rendering Reality</p>
                                 <p className="text-xs text-amber-500 font-mono uppercase tracking-widest animate-pulse">Diffusion models active...</p>
                             </div>
                         )}
                        
                        {mode === 'analyze' && analysisResult ? (
                            <div className="w-full bg-white dark:bg-slate-900 p-10 h-full overflow-y-auto scrollbar-hide">
                                <h3 className="font-bold text-2xl text-foreground mb-6 border-b border-border pb-6 flex items-center gap-3">
                                    <ScanEye className="w-8 h-8 text-primary" /> Vision Report
                                </h3>
                                <p className="whitespace-pre-wrap text-muted-foreground leading-loose font-serif text-xl">{analysisResult}</p>
                            </div>
                        ) : resultImage ? (
                            <div className="relative group w-full h-full flex flex-col items-center justify-center animate-slide-up bg-[url('https://grainy-gradients.vercel.app/noise.svg')]">
                                <img src={resultImage} className="max-w-full max-h-[70vh] object-contain shadow-2xl" />
                                <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col md:flex-row justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity gap-4">
                                    <div>
                                        <p className="text-white font-black text-lg line-clamp-1">{prompt}</p>
                                        <p className="text-white/50 text-xs font-bold uppercase tracking-widest mt-1">Generated via Imagen</p>
                                    </div>
                                    <div className="flex gap-3 w-full md:w-auto">
                                        <a href={resultImage} download={`ilive-legacy.png`} className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider backdrop-blur-md transition-all flex items-center gap-2 flex-1 md:flex-none justify-center"><Download className="w-4 h-4" /> Save</a>
                                        <button onClick={handleSave} className="bg-amber-500 hover:bg-amber-600 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 transition-all flex-1 md:flex-none justify-center"><BookPlus className="w-4 h-4" /> Vault</button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center text-slate-800">
                                <div className="w-24 h-24 md:w-32 md:h-32 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/5">
                                    <ImageIconLucide className="w-12 h-12 md:w-16 md:h-16 opacity-20" />
                                </div>
                                <p className="font-black uppercase tracking-[0.3em] text-xs md:text-sm text-slate-700">Output Buffer Empty</p>
                            </div>
                        )}
                    </div>

                    {/* Recent Creations Gallery */}
                    <div className="bg-card p-8 rounded-[2.5rem] border border-border shadow-soft">
                        <h3 className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground mb-6 flex items-center gap-2">
                            <History className="w-4 h-4" /> Recent Creations
                        </h3>
                        {recentImages.length > 0 ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                                {recentImages.map((img) => (
                                    <div key={img.id} className="aspect-square rounded-2xl overflow-hidden relative group cursor-pointer border border-border" onClick={() => { setResultImage(img.media!.source); setPrompt(img.content); }}>
                                        <img src={img.media!.source} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Maximize2 className="w-6 h-6 text-white" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 flex flex-col items-center opacity-50">
                                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                                    <Palette className="w-8 h-8 text-muted-foreground" />
                                </div>
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Gallery Empty</p>
                                <p className="text-sm text-muted-foreground mt-2 max-w-xs">Create your first visual memory to populate this archive.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ImageStudio;
