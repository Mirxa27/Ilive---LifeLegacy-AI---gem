
import React, { useState, useEffect } from 'react';
import { ImageIcon, Wand2, RefreshCw, Loader2, Download, Maximize2, ScanEye, Settings2, Upload, Sparkles, BookPlus, Key, Image as ImageIconLucide } from 'lucide-react';
import { generateLegacyImage, editLegacyImage, analyzeImage } from '../services/geminiService';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';

declare var Toastify: any;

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

    useEffect(() => {
        checkKeyStatus();
    }, []);

    const checkKeyStatus = async () => {
        const selected = await window.aistudio?.hasSelectedApiKey();
        setHasKey(!!selected);
    };

    const handleSelectKey = async () => {
        await window.aistudio?.openSelectKey();
        setHasKey(true);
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
            if (typeof Toastify !== 'undefined') Toastify({ text: e.message || "Operation failed", style: { background: "#ef4444" } }).showToast();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12 animate-fade-in">
             <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h2 className="text-4xl font-bold text-foreground font-serif flex items-center gap-3">
                        <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-xl text-amber-600 dark:text-amber-400">
                             <ImageIconLucide className="w-8 h-8" />
                        </div>
                        Visual Studio
                    </h2>
                    <p className="text-muted-foreground mt-2 text-lg font-light">Bring your imagination and archives to high-definition reality.</p>
                </div>
                <div className="flex bg-muted p-1 rounded-xl shadow-inner border border-border">
                    {(['create', 'edit', 'analyze'] as const).map((m) => (
                        <button key={m} onClick={() => setMode(m)} className={`px-6 py-2 rounded-lg text-sm font-bold capitalize transition-all ${mode === m ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>{m}</button>
                    ))}
                </div>
            </header>

            {!hasKey && quality === 'high' && mode === 'create' && (
                <div className="mb-8 p-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-[2rem] flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="bg-amber-600 text-white p-3 rounded-2xl shadow-lg"><Key className="w-6 h-6" /></div>
                        <div>
                            <h4 className="font-bold text-amber-900 dark:text-amber-200">Unlock Ultra-HD Generation</h4>
                            <p className="text-sm text-amber-700 dark:text-amber-400">High-definition generation requires a valid service key.</p>
                        </div>
                    </div>
                    <button onClick={handleSelectKey} className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-6 py-3 rounded-xl shadow-md transition-all">Select Key</button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="space-y-6">
                    {(mode === 'edit' || mode === 'analyze') && (
                        <div className="bg-card p-6 rounded-[2.5rem] border border-border shadow-soft">
                             <label className="block text-xs font-bold text-muted-foreground uppercase mb-4 tracking-widest">Source Material</label>
                             <div className="relative group rounded-2xl overflow-hidden bg-muted/50 border border-dashed border-border aspect-square flex items-center justify-center cursor-pointer hover:border-primary transition-colors">
                                {sourceImage ? <img src={sourceImage} className="w-full h-full object-cover" /> : <div className="text-center p-6 text-muted-foreground"><Upload className="w-10 h-10 mx-auto mb-2 opacity-50" /><span className="text-sm font-bold block">Upload Photo</span></div>}
                                <input type="file" onChange={handleUpload} className="absolute inset-0 opacity-0 cursor-pointer z-20" accept="image/*" />
                             </div>
                        </div>
                    )}

                    <div className="bg-card p-6 rounded-[2.5rem] border border-border shadow-soft">
                        <label className="block text-xs font-bold text-muted-foreground uppercase mb-4 tracking-widest">
                            {mode === 'create' ? 'Visual Prompt' : mode === 'edit' ? 'Transformation Rules' : 'Analysis Prompt'}
                        </label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-muted/30 border border-border rounded-2xl p-4 h-40 focus:ring-2 focus:ring-primary/20 outline-none resize-none mb-6 text-foreground placeholder:text-muted-foreground transition-all"
                            placeholder={mode === 'create' ? "A digital oil painting of a family picnic in the 1920s..." : "Adjust lighting and add a soft sepia filter..."}
                        />

                        {mode === 'create' && (
                            <div className="space-y-6 mb-8">
                                <div>
                                    <label className="block text-xs font-bold text-muted-foreground uppercase mb-3 tracking-widest">Render Quality</label>
                                    <div className="flex bg-muted p-1 rounded-xl">
                                        <button onClick={() => setQuality('standard')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${quality === 'standard' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Standard</button>
                                        <button onClick={() => setQuality('high')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${quality === 'high' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>High Definition</button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-muted-foreground uppercase mb-3 tracking-widest">Aspect Ratio</label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {(['1:1', '3:4', '4:3', '16:9', '9:16'] as const).map(ratio => (
                                            <button key={ratio} onClick={() => setAspectRatio(ratio)} className={`py-2 rounded-lg border text-[10px] font-bold transition-all ${aspectRatio === ratio ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-500 text-amber-700 dark:text-amber-400' : 'bg-background border-border text-muted-foreground hover:border-primary/50'}`}>{ratio}</button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode !== 'create' && !sourceImage)}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-4 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-95"
                        >
                            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : mode === 'analyze' ? <ScanEye className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                            {mode === 'create' ? 'Generate Visual' : mode === 'edit' ? 'Apply Edit' : 'Analyze Image'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 bg-card rounded-[2.5rem] border border-border shadow-soft flex items-center justify-center min-h-[500px] relative p-8 lg:col-span-2 overflow-hidden">
                     {loading && (
                         <div className="absolute inset-0 bg-background/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center animate-fade-in">
                             <div className="relative mb-4">
                                <div className="absolute inset-0 bg-amber-500/20 blur-xl rounded-full animate-pulse"></div>
                                <Loader2 className="w-16 h-16 text-amber-500 animate-spin relative z-10" />
                             </div>
                             <p className="font-bold text-foreground font-serif tracking-wide">Synchronizing vision...</p>
                         </div>
                     )}
                    
                    {mode === 'analyze' && analysisResult ? (
                        <div className="w-full bg-muted/30 p-8 rounded-3xl border border-border h-full overflow-y-auto scrollbar-hide">
                            <h3 className="font-bold text-xl text-foreground mb-4 border-b border-border pb-4 flex items-center gap-2">
                                <ScanEye className="w-6 h-6 text-primary" /> Vision Report
                            </h3>
                            <p className="whitespace-pre-wrap text-muted-foreground leading-loose font-serif text-lg">{analysisResult}</p>
                        </div>
                    ) : resultImage ? (
                        <div className="relative group w-full h-full flex flex-col items-center justify-center animate-slide-up">
                            <img src={resultImage} className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl" />
                            <div className="mt-8 flex gap-3">
                                <a href={resultImage} download={`ilive-legacy.png`} className="bg-muted hover:bg-muted/80 text-foreground border border-border px-6 py-3 rounded-full font-bold shadow-sm flex items-center gap-2 transition-all"><Download className="w-4 h-4" /> Download</a>
                                <button onClick={async () => {
                                    await StorageService.Journal.add({ id: Date.now().toString(), title: "Visual Memory", content: prompt, date: new Date().toLocaleDateString(), media: { type: 'image', source: resultImage, mimeType: 'image/png' } });
                                    if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Vault", style: { background: "#10b981" } }).showToast();
                                }} className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-full font-bold shadow-lg flex items-center gap-2 transition-all"><BookPlus className="w-4 h-4" /> Save to Journal</button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-muted-foreground/30">
                            <ImageIconLucide className="w-24 h-24 mx-auto mb-4 opacity-50" />
                            <p className="font-serif text-xl italic">Studio Output</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ImageStudio;
