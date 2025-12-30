
import React, { useState, useEffect } from 'react';
import { ImageIcon, Wand2, RefreshCw, Loader2, Download, Maximize2, ScanEye, Settings2, Upload, Sparkles, BookPlus, Key } from 'lucide-react';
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
        <div className="max-w-6xl mx-auto pb-12">
             <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h2 className="text-4xl font-bold text-slate-900 font-serif flex items-center gap-3">
                        <div className="bg-amber-100 p-2 rounded-xl text-amber-600">
                             <ImageIcon className="w-8 h-8" />
                        </div>
                        Visual Studio
                    </h2>
                    <p className="text-slate-500 mt-2 text-lg font-light">Bring your imagination and archives to high-definition reality.</p>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner">
                    {(['create', 'edit', 'analyze'] as const).map((m) => (
                        <button key={m} onClick={() => setMode(m)} className={`px-6 py-2 rounded-lg text-sm font-bold capitalize transition-all ${mode === m ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}>{m}</button>
                    ))}
                </div>
            </header>

            {!hasKey && quality === 'high' && mode === 'create' && (
                <div className="mb-8 p-6 bg-amber-50 border border-amber-200 rounded-3xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="bg-amber-600 text-white p-3 rounded-2xl shadow-lg"><Key className="w-6 h-6" /></div>
                        <div>
                            <h4 className="font-bold text-amber-900">Unlock Ultra-HD Generation</h4>
                            <p className="text-sm text-amber-700">High-definition generation requires a valid service key for rendering processing.</p>
                        </div>
                    </div>
                    <button onClick={handleSelectKey} className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-6 py-3 rounded-xl shadow-md transition-all">Select Key</button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="space-y-6">
                    {(mode === 'edit' || mode === 'analyze') && (
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                             <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest">Source Material</label>
                             <div className="relative group rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 aspect-square flex items-center justify-center cursor-pointer">
                                {sourceImage ? <img src={sourceImage} className="w-full h-full object-cover" /> : <div className="text-center p-6 text-slate-400"><Upload className="w-10 h-10 mx-auto mb-2" /><span className="text-sm font-bold">Upload Photo</span></div>}
                                <input type="file" onChange={handleUpload} className="absolute inset-0 opacity-0 cursor-pointer z-20" accept="image/*" />
                             </div>
                        </div>
                    )}

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-card">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest">
                            {mode === 'create' ? 'Visual Prompt' : mode === 'edit' ? 'Transformation Rules' : 'Analysis Prompt'}
                        </label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 h-40 focus:ring-4 focus:ring-amber-500/10 outline-none resize-none mb-6"
                            placeholder={mode === 'create' ? "A digital oil painting of a family picnic in the 1920s..." : "Adjust lighting and add a soft sepia filter..."}
                        />

                        {mode === 'create' && (
                            <div className="space-y-6 mb-8">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-3 tracking-widest">Render Quality</label>
                                    <div className="flex bg-slate-50 p-1 rounded-xl">
                                        <button onClick={() => setQuality('standard')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${quality === 'standard' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}>Standard</button>
                                        <button onClick={() => setQuality('high')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${quality === 'high' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}>High Definition</button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-3 tracking-widest">Aspect Ratio</label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {(['1:1', '3:4', '4:3', '16:9', '9:16'] as const).map(ratio => (
                                            <button key={ratio} onClick={() => setAspectRatio(ratio)} className={`py-2 rounded-lg border text-[10px] font-bold ${aspectRatio === ratio ? 'bg-amber-50 border-amber-500 text-amber-700' : 'bg-white border-slate-200 text-slate-500'}`}>{ratio}</button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode !== 'create' && !sourceImage)}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : mode === 'analyze' ? <ScanEye className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                            {mode === 'create' ? 'Generate Visual' : mode === 'edit' ? 'Apply Edit' : 'Analyze Image'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-card flex items-center justify-center min-h-[500px] relative p-8">
                     {loading && <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center"><Loader2 className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4" /><p className="font-bold text-slate-900">Synchronizing vision...</p></div>}
                    
                    {mode === 'analyze' && analysisResult ? (
                        <div className="w-full bg-slate-50 p-8 rounded-2xl border border-slate-100">
                            <h3 className="font-bold text-slate-900 mb-4 border-b pb-4">Vision Report</h3>
                            <p className="whitespace-pre-wrap text-slate-600 leading-loose">{analysisResult}</p>
                        </div>
                    ) : resultImage ? (
                        <div className="relative group w-full h-full flex flex-col items-center justify-center">
                            <img src={resultImage} className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl" />
                            <div className="mt-6 flex gap-3">
                                <a href={resultImage} download={`ilive-legacy.png`} className="bg-slate-900 text-white px-6 py-3 rounded-full font-bold shadow-lg flex items-center gap-2"><Download className="w-4 h-4" /> Download</a>
                                <button onClick={() => {
                                    StorageService.Journal.add({ id: Date.now().toString(), title: "Visual Memory", content: prompt, date: new Date().toLocaleDateString(), media: { type: 'image', source: resultImage, mimeType: 'image/png' } });
                                    if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Journal", style: { background: "#10b981" } }).showToast();
                                }} className="bg-emerald-600 text-white px-6 py-3 rounded-full font-bold shadow-lg flex items-center gap-2"><BookPlus className="w-4 h-4" /> Save to Journal</button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-slate-300">
                            <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-10" />
                            <p>Studio Output</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ImageStudio;
