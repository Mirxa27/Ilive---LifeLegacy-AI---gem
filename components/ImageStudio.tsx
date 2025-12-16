import React, { useState } from 'react';
import { ImageIcon, Wand2, RefreshCw, Loader2, Download, Maximize2, ScanEye, Settings2, Upload, Sparkles, BookPlus } from 'lucide-react';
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
    const [resolution, setResolution] = useState<'1K' | '2K' | '4K'>('1K');
    const [aspectRatio, setAspectRatio] = useState<"1:1" | "3:4" | "4:3" | "16:9" | "9:16">("1:1");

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
        setLoading(true);
        setAnalysisResult(null);
        try {
            if (mode === 'create') {
                if (!prompt) throw new Error("Please enter a prompt.");
                const img = await generateLegacyImage(prompt, resolution, aspectRatio);
                setResultImage(img);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Image generated!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'edit') {
                if (!prompt) throw new Error("Please enter instructions.");
                if (!sourceImage) throw new Error("Please upload an image to edit.");
                const base64 = sourceImage.split(',')[1];
                const img = await editLegacyImage(base64, prompt);
                setResultImage(img);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Image edited!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'analyze') {
                if (!sourceImage) throw new Error("Please upload an image to analyze.");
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

    const saveToJournal = () => {
        if (!resultImage) return;
        const entry: JournalEntry = {
            id: Date.now().toString(),
            title: mode === 'create' ? "AI Art Creation" : "Image Transformation",
            content: prompt || "An artistic creation from the Visual Studio.",
            date: new Date().toLocaleDateString(),
            media: {
                type: 'image',
                source: resultImage,
                mimeType: 'image/png'
            }
        };
        
        StorageService.Journal.add(entry);
        if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Life Journal", style: { background: "#10b981" } }).showToast();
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
                    <p className="text-slate-500 mt-2 text-lg font-light">Create, edit, or analyze memories with Gemini Vision.</p>
                </div>
                <div className="flex bg-slate-100 p-1.5 rounded-xl shadow-inner w-full md:w-auto overflow-x-auto">
                    {(['create', 'edit', 'analyze'] as const).map((m) => (
                        <button 
                            key={m}
                            onClick={() => setMode(m)}
                            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold capitalize transition-all whitespace-nowrap ${mode === m ? 'bg-white shadow text-slate-900 ring-1 ring-slate-200' : 'text-slate-400 hover:text-slate-700'}`}
                        >
                            {m}
                        </button>
                    ))}
                </div>
            </header>

            <div className="flex flex-col lg:flex-row gap-8 h-full">
                {/* Inputs */}
                <div className="w-full lg:w-96 space-y-6 flex-shrink-0">
                    {(mode === 'edit' || mode === 'analyze') && (
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                             <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest">Source Image</label>
                             <div className="relative group rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 aspect-video flex items-center justify-center cursor-pointer hover:border-brand-300 transition-colors">
                                {sourceImage ? (
                                    <img src={sourceImage} alt="Source" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="text-center p-6">
                                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-2 text-slate-400">
                                            <Upload className="w-6 h-6" />
                                        </div>
                                        <span className="text-sm font-medium text-slate-500">Upload Image</span>
                                    </div>
                                )}
                                <input type="file" onChange={handleUpload} className="absolute inset-0 opacity-0 cursor-pointer z-20" accept="image/*" />
                                {sourceImage && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                        <span className="text-white font-bold text-sm bg-white/20 backdrop-blur-md px-4 py-2 rounded-full">Change Image</span>
                                    </div>
                                )}
                             </div>
                        </div>
                    )}

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-card">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest flex items-center gap-2">
                            <Wand2 className="w-4 h-4" />
                            {mode === 'create' ? 'Prompt' : mode === 'edit' ? 'Instructions' : 'Question (Optional)'}
                        </label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 h-40 focus:bg-white focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 outline-none resize-none mb-6 transition-all text-slate-700 placeholder:text-slate-400"
                            placeholder={mode === 'create' ? "A digital oil painting of a futuristic city..." : mode === 'edit' ? "Make it look like a vintage photo..." : "Describe the details in this image..."}
                        />

                        {mode === 'create' && (
                            <div className="space-y-6 mb-8">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-3 tracking-widest">Quality</label>
                                    <div className="flex bg-slate-50 p-1 rounded-xl">
                                        {(['1K', '2K', '4K'] as const).map(res => (
                                            <button 
                                                key={res}
                                                onClick={() => setResolution(res)}
                                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${resolution === res ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                            >
                                                {res}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-3 tracking-widest">Aspect Ratio</label>
                                    <div className="grid grid-cols-5 gap-2">
                                        {(['1:1', '3:4', '4:3', '16:9', '9:16'] as const).map(ratio => (
                                            <button 
                                                key={ratio}
                                                onClick={() => setAspectRatio(ratio)}
                                                className={`py-2 rounded-lg border text-[10px] font-bold transition-all ${aspectRatio === ratio ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                                            >
                                                {ratio}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode !== 'create' && !sourceImage)}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg shadow-slate-900/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-95"
                        >
                            {loading ? <Loader2 className="animate-spin w-5 h-5" /> : mode === 'analyze' ? <ScanEye className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                            {mode === 'create' ? 'Generate Art' : mode === 'edit' ? 'Apply Magic' : 'Analyze Image'}
                        </button>
                    </div>
                </div>

                {/* Output */}
                <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-card flex items-center justify-center min-h-[500px] relative overflow-hidden p-8">
                     {/* Background Pattern */}
                     {!resultImage && !analysisResult && (
                         <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px]"></div>
                     )}

                     {loading && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm z-20">
                            <div className="w-16 h-16 border-4 border-brand-100 border-t-brand-600 rounded-full animate-spin mb-4"></div>
                            <p className="text-slate-900 font-bold text-lg animate-pulse">Creating masterpiece...</p>
                            <p className="text-slate-400 text-sm mt-1">Powered by Gemini Pro Vision</p>
                        </div>
                    )}
                    
                    {mode === 'analyze' && analysisResult ? (
                        <div className="w-full max-w-2xl bg-slate-50 p-8 rounded-2xl border border-slate-100 animate-fade-in">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-3 text-lg border-b border-slate-200 pb-4">
                                <ScanEye className="w-6 h-6 text-brand-600" />
                                Analysis Report
                            </h3>
                            <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed">
                                <p className="whitespace-pre-wrap">{analysisResult}</p>
                            </div>
                        </div>
                    ) : resultImage ? (
                        <div className="relative group w-full h-full flex items-center justify-center animate-fade-in">
                            <img src={resultImage} alt="Result" className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl" />
                            <div className="absolute bottom-6 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                                <a href={resultImage} download={`ilive-legacy-${Date.now()}.png`} className="bg-white text-slate-900 px-6 py-3 rounded-full font-bold shadow-lg hover:bg-slate-50 flex items-center gap-2">
                                    <Download className="w-4 h-4" /> Download
                                </a>
                                <button 
                                    onClick={saveToJournal}
                                    className="bg-emerald-600 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:bg-emerald-700 flex items-center gap-2"
                                >
                                    <BookPlus className="w-4 h-4" /> Save to Journal
                                </button>
                                <button className="bg-slate-900 text-white p-3 rounded-full shadow-lg hover:bg-slate-800" onClick={() => window.open(resultImage, '_blank')}>
                                    <Maximize2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center">
                            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-100 text-slate-300">
                                <ImageIcon className="w-10 h-10" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-300">Canvas Empty</h3>
                            <p className="text-slate-400 mt-2">Configure settings on the left to begin.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ImageStudio;
