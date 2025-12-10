import React, { useState } from 'react';
import { Video, Sparkles, Upload, Loader2, Play, ScanEye, Film, MonitorPlay } from 'lucide-react';
import { generateVeoVideo, analyzeVideo } from '../services/geminiService';

declare var Toastify: any;

const VeoStudio: React.FC = () => {
    const [mode, setMode] = useState<'generate' | 'analyze'>('generate');
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
    const [loading, setLoading] = useState(false);
    const [resultUri, setResultUri] = useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<{data: string, type: string} | null>(null);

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
        setLoading(true);
        setResultUri(null); 
        setAnalysisResult(null);

        try {
            if (mode === 'generate') {
                if (!prompt && !selectedFile) return;
                const imageBytes = selectedFile?.type.startsWith('image') ? selectedFile.data.split(',')[1] : undefined;
                const uri = await generateVeoVideo(prompt || "Animate this image cinematically", aspectRatio, imageBytes);
                setResultUri(uri);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Video generated successfully!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'analyze') {
                if (!selectedFile || !selectedFile.type.startsWith('video')) {
                     throw new Error("Please upload a video file for analysis.");
                }
                const base64Video = selectedFile.data.split(',')[1];
                const text = await analyzeVideo(base64Video, selectedFile.type, prompt);
                setAnalysisResult(text);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Video analyzed!", style: { background: "#10b981" } }).showToast();
            }
        } catch (error: any) {
            console.error(error);
            if (typeof Toastify !== 'undefined') {
                 Toastify({ 
                     text: error.message || "Operation failed.", 
                     duration: 5000,
                     style: { background: "#ef4444" } 
                }).showToast();
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h2 className="text-4xl font-bold text-slate-900 font-serif flex items-center gap-3">
                         <div className="bg-indigo-100 p-2 rounded-xl text-indigo-600">
                             <Video className="w-8 h-8" />
                        </div>
                        Motion Legacy
                    </h2>
                    <p className="text-slate-500 mt-2 text-lg font-light">Generate cinematic memories with Veo or analyze video archives.</p>
                </div>
                 <div className="flex bg-slate-100 p-1.5 rounded-xl shadow-inner w-full md:w-auto">
                    <button 
                        onClick={() => setMode('generate')}
                        className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'generate' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-200' : 'text-slate-400 hover:text-slate-700'}`}
                    >
                        Generate
                    </button>
                    <button 
                         onClick={() => setMode('analyze')}
                         className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'analyze' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-200' : 'text-slate-400 hover:text-slate-700'}`}
                    >
                        Analyze
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Controls */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-3xl shadow-card border border-slate-100">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest">
                            {mode === 'generate' ? 'Reference Image (Optional)' : 'Source Video'}
                        </label>
                        <div className="relative group rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 aspect-video flex items-center justify-center cursor-pointer hover:border-brand-300 transition-colors">
                            <input 
                                type="file" 
                                onChange={handleFileUpload} 
                                className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                                accept={mode === 'generate' ? "image/*" : "video/*"}
                            />
                            {selectedFile ? (
                                <div className="relative w-full h-full flex items-center justify-center">
                                    {selectedFile.type.startsWith('image') ? (
                                        <img src={selectedFile.data} alt="Reference" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="bg-indigo-50 p-4 rounded-xl text-indigo-600 flex flex-col items-center">
                                            <Film className="w-8 h-8 mb-2" />
                                            <p className="text-xs font-bold uppercase tracking-wider">Video Loaded</p>
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                        <span className="text-white font-bold text-sm bg-white/20 backdrop-blur-md px-4 py-2 rounded-full">Change File</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center text-slate-400">
                                    <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <span className="text-xs font-bold uppercase tracking-wider block">Upload {mode === 'generate' ? 'Photo' : 'Video'}</span>
                                    <span className="text-xs opacity-60">Drag & drop or click</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl shadow-card border border-slate-100">
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-4 tracking-widest">
                            {mode === 'generate' ? 'Prompt' : 'Instructions (Optional)'}
                        </label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 h-32 focus:bg-white focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 outline-none resize-none transition-all text-slate-700 placeholder:text-slate-400 mb-6"
                            placeholder={mode === 'generate' ? "Cinematic shot of..." : "Describe what happens in this video..."}
                        />
                        
                        {mode === 'generate' && (
                             <div className="mb-8">
                                <label className="block text-xs font-bold text-slate-400 uppercase mb-3 tracking-widest">Aspect Ratio</label>
                                <div className="flex bg-slate-50 p-1 rounded-xl">
                                    <button 
                                        onClick={() => setAspectRatio('16:9')}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${aspectRatio === '16:9' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        16:9 Landscape
                                    </button>
                                    <button 
                                        onClick={() => setAspectRatio('9:16')}
                                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${aspectRatio === '9:16' ? 'bg-white shadow text-slate-900 ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        9:16 Portrait
                                    </button>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode === 'analyze' && !selectedFile)}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-lg shadow-slate-900/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:scale-95"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Processing...
                                </>
                            ) : mode === 'analyze' ? (
                                <>
                                    <ScanEye className="w-5 h-5" />
                                    Analyze Video
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-5 h-5" />
                                    Generate Video
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Preview / Result */}
                <div className={`lg:col-span-2 rounded-3xl overflow-hidden flex items-center justify-center min-h-[400px] border relative ${mode === 'analyze' && analysisResult ? 'bg-white border-slate-100 items-start p-8 shadow-card' : 'bg-black border-slate-800 shadow-2xl'}`}>
                    {loading && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 bg-black/60 z-10 backdrop-blur-md">
                            <Loader2 className="w-12 h-12 animate-spin mb-4" />
                            <p className="animate-pulse font-bold tracking-widest text-sm uppercase">Veo is dreaming...</p>
                        </div>
                    )}
                    
                    {mode === 'analyze' && analysisResult ? (
                         <div className="w-full h-full overflow-y-auto">
                            <h3 className="font-bold text-slate-900 mb-6 flex items-center gap-3 text-lg border-b border-slate-100 pb-4">
                                <ScanEye className="w-6 h-6 text-indigo-600" />
                                Analysis Report
                            </h3>
                            <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed">
                                <p className="whitespace-pre-wrap">{analysisResult}</p>
                            </div>
                        </div>
                    ) : resultUri ? (
                        <video 
                            src={resultUri} 
                            controls 
                            autoPlay 
                            loop 
                            className="w-full h-full object-contain"
                        />
                    ) : (
                        <div className="text-center text-slate-600">
                            <div className="w-24 h-24 rounded-full border-2 border-slate-800 flex items-center justify-center mx-auto mb-6 opacity-30">
                                <MonitorPlay className="w-10 h-10" />
                            </div>
                            <p className="text-slate-500 font-medium">Output Preview</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VeoStudio;