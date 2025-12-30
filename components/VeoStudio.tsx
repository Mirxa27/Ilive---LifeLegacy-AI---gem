
import React, { useState, useEffect } from 'react';
import { Video, Sparkles, Upload, Loader2, Play, ScanEye, Film, MonitorPlay, BookPlus, Key } from 'lucide-react';
import { generateVeoVideo, analyzeVideo } from '../services/geminiService';
import StorageService from '../services/storageService';
import { JournalEntry } from '../types';

declare var Toastify: any;

const VeoStudio: React.FC = () => {
    const [mode, setMode] = useState<'generate' | 'analyze'>('generate');
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
    const [loading, setLoading] = useState(false);
    const [loadingText, setLoadingText] = useState('Processing...');
    const [resultUri, setResultUri] = useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<{data: string, type: string} | null>(null);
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
        }

        setLoading(true);
        setResultUri(null); 
        setAnalysisResult(null);

        try {
            if (mode === 'generate') {
                const imageBytes = selectedFile?.type.startsWith('image') ? selectedFile.data.split(',')[1] : undefined;
                setLoadingText('Initializing generation...');
                
                const uri = await generateVeoVideo(prompt, aspectRatio, imageBytes);
                setResultUri(uri);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Legacy Motion Archived!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'analyze') {
                if (!selectedFile) throw new Error("Please upload a video file for analysis.");
                setLoadingText('Scanning frames...');
                const base64Video = selectedFile.data.split(',')[1];
                const text = await analyzeVideo(base64Video, selectedFile.type, prompt);
                setAnalysisResult(text);
            }
        } catch (error: any) {
            console.error(error);
            if (typeof Toastify !== 'undefined') {
                 Toastify({ 
                     text: error.message || "Operation failed. Check your connection status.", 
                     style: { background: "#ef4444" } 
                }).showToast();
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto pb-12 animate-fade-in">
            <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h2 className="text-4xl font-bold text-foreground font-serif flex items-center gap-3">
                         <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-xl text-blue-600">
                             <Video className="w-8 h-8" />
                        </div>
                        Motion Legacy
                    </h2>
                    <p className="text-muted-foreground mt-2 text-lg font-light">Bring still memories to life or analyze vintage footage.</p>
                </div>
                 <div className="flex bg-muted p-1 rounded-xl shadow-inner w-full md:w-auto">
                    <button onClick={() => setMode('generate')} className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'generate' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Generate</button>
                    <button onClick={() => setMode('analyze')} className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'analyze' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Analyze</button>
                </div>
            </header>

            {!hasKey && mode === 'generate' && (
                <div className="mb-8 p-6 bg-blue-50 border border-blue-200 rounded-3xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg">
                            <Key className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-blue-900">Unlock Premium Generation</h4>
                            <p className="text-sm text-blue-700">Video generation requires a valid service key for high-definition rendering.</p>
                        </div>
                    </div>
                    <button onClick={handleSelectKey} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-md">
                        Select Service Key
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Controls */}
                <div className="space-y-6">
                    <div className="bg-card p-6 rounded-3xl shadow-card border border-border">
                        <label className="block text-xs font-bold text-muted-foreground uppercase mb-4 tracking-widest">
                            {mode === 'generate' ? 'Source Photo' : 'Source Video'}
                        </label>
                        <div className="relative group rounded-2xl overflow-hidden bg-muted/50 border border-dashed border-border aspect-video flex items-center justify-center cursor-pointer hover:border-primary transition-colors">
                            <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept={mode === 'generate' ? "image/*" : "video/*"} />
                            {selectedFile ? (
                                <div className="relative w-full h-full">
                                    {selectedFile.type.startsWith('image') ? <img src={selectedFile.data} className="w-full h-full object-cover" /> : <div className="flex flex-col items-center justify-center h-full text-blue-500"><Film className="w-10 h-10 mb-2" /><p className="text-xs font-bold">Video Ready</p></div>}
                                </div>
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <span className="text-xs font-bold uppercase tracking-wider block">Upload File</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-card p-6 rounded-3xl shadow-card border border-border">
                        <label className="block text-xs font-bold text-muted-foreground uppercase mb-4 tracking-widest">Prompt / Directions</label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-muted/50 border border-border rounded-2xl p-4 h-32 focus:ring-2 focus:ring-primary outline-none resize-none mb-6"
                            placeholder={mode === 'generate' ? "Animate this photo showing gentle rain in the background..." : "Summarize the events in this video..."}
                        />
                        
                        {mode === 'generate' && (
                             <div className="mb-8">
                                <label className="block text-xs font-bold text-muted-foreground uppercase mb-3 tracking-widest">Aspect Ratio</label>
                                <div className="flex bg-muted p-1 rounded-xl">
                                    <button onClick={() => setAspectRatio('16:9')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${aspectRatio === '16:9' ? 'bg-background shadow' : ''}`}>16:9</button>
                                    <button onClick={() => setAspectRatio('9:16')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${aspectRatio === '9:16' ? 'bg-background shadow' : ''}`}>9:16</button>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode === 'analyze' && !selectedFile)}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> {loadingText}</> : mode === 'analyze' ? <><ScanEye className="w-5 h-5" /> Analyze</> : <><Sparkles className="w-5 h-5" /> Generate</>}
                        </button>
                    </div>
                </div>

                {/* Preview */}
                <div className={`lg:col-span-2 rounded-3xl overflow-hidden flex items-center justify-center min-h-[400px] border ${analysisResult ? 'bg-card p-8 items-start' : 'bg-black shadow-2xl'}`}>
                    {loading && <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-white z-20"><Loader2 className="w-16 h-16 animate-spin mb-4" /><p className="font-bold uppercase tracking-widest">{loadingText}</p></div>}
                    
                    {analysisResult ? (
                         <div className="w-full">
                            <h3 className="font-bold text-lg mb-4 flex items-center gap-2 border-b pb-4"><ScanEye className="w-5 h-5 text-blue-600" /> Analysis Report</h3>
                            <p className="whitespace-pre-wrap text-muted-foreground leading-loose">{analysisResult}</p>
                        </div>
                    ) : resultUri ? (
                        <div className="w-full h-full flex flex-col">
                            <video src={resultUri} controls autoPlay loop className="flex-1 w-full object-contain" />
                            <div className="bg-slate-900 p-4 flex justify-end">
                                <button onClick={() => {
                                    StorageService.Journal.add({ id: Date.now().toString(), title: "Motion Memory", content: prompt, date: new Date().toLocaleDateString(), media: { type: 'video', source: resultUri, mimeType: 'video/mp4' } });
                                    if (typeof Toastify !== 'undefined') Toastify({ text: "Saved to Journal", style: { background: "#10b981" } }).showToast();
                                }} className="bg-white text-slate-900 px-6 py-2 rounded-full font-bold text-sm flex items-center gap-2"><BookPlus className="w-4 h-4" /> Save Memory</button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-slate-600">
                            <MonitorPlay className="w-12 h-12 mx-auto mb-4 opacity-20" />
                            <p>Output Preview</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VeoStudio;
