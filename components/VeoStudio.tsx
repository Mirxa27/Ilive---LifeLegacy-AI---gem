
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
                setLoadingText('Initializing Veo temporal engine...');
                
                // Start generation
                const uri = await generateVeoVideo(prompt, aspectRatio, imageBytes);
                setResultUri(uri);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Temporal Sequence Archived!", style: { background: "#10b981" } }).showToast();
            } else if (mode === 'analyze') {
                if (!selectedFile) throw new Error("Upload source footage for archival analysis.");
                setLoadingText('Scanning temporal frames...');
                const base64Video = selectedFile.data.split(',')[1];
                const text = await analyzeVideo(base64Video, selectedFile.type, prompt);
                setAnalysisResult(text);
            }
        } catch (error: any) {
            console.error(error);
            if (typeof Toastify !== 'undefined') {
                 Toastify({ 
                     text: error.message || "Synthesis failed. Check connection.", 
                     style: { background: "#ef4444" } 
                }).showToast();
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToJournal = async () => {
        if (!resultUri) return;
        setSaving(true);
        try {
            // Convert Blob URL to Base64 for persistence
            const response = await fetch(resultUri);
            const blob = await response.blob();
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result as string;
                // Updated to use async add for IDB support
                await StorageService.Journal.add({ 
                    id: Date.now().toString(), 
                    title: "Motion Memory", 
                    content: prompt, 
                    date: new Date().toLocaleDateString(), 
                    media: { type: 'video', source: base64, mimeType: 'video/mp4' } 
                });
                if (typeof Toastify !== 'undefined') Toastify({ text: "Archived to Vault (Secure Storage)", style: { background: "#10b981" } }).showToast();
                setSaving(false);
            };
            reader.readAsDataURL(blob);
        } catch (e) {
            console.error("Failed to save video", e);
            if (typeof Toastify !== 'undefined') Toastify({ text: "Persistence Error", style: { background: "#ef4444" } }).showToast();
            setSaving(false);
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
                        Temporal Cinema
                    </h2>
                    <p className="text-muted-foreground mt-2 text-lg font-light">Reanimate static moments into high-fidelity cinematic motion.</p>
                </div>
                 <div className="flex bg-muted p-1 rounded-xl shadow-inner w-full md:w-auto">
                    <button onClick={() => setMode('generate')} className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'generate' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Synthesize</button>
                    <button onClick={() => setMode('analyze')} className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'analyze' ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>Decipher</button>
                </div>
            </header>

            {!hasKey && mode === 'generate' && (
                <div className="mb-8 p-6 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-600 text-white p-3 rounded-2xl shadow-lg">
                            <Key className="w-6 h-6" />
                        </div>
                        <div>
                            <h4 className="font-bold text-blue-900 dark:text-blue-200">Unlock Premium Rendering</h4>
                            <p className="text-sm text-blue-700 dark:text-blue-400">Cinematic generation requires a verified compute key.</p>
                        </div>
                    </div>
                    <button onClick={handleSelectKey} className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-md">
                        Authenticate Key
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Controls */}
                <div className="space-y-6">
                    <div className="bg-card p-6 rounded-3xl shadow-card border border-border">
                        <label className="block text-xs font-bold text-muted-foreground uppercase mb-4 tracking-widest">
                            {mode === 'generate' ? 'Reference Frame (Optional)' : 'Source Footage'}
                        </label>
                        <div className="relative group rounded-2xl overflow-hidden bg-muted/50 border border-dashed border-border aspect-video flex items-center justify-center cursor-pointer hover:border-primary transition-colors">
                            <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" accept={mode === 'generate' ? "image/*" : "video/*"} />
                            {selectedFile ? (
                                <div className="relative w-full h-full">
                                    {selectedFile.type.startsWith('image') ? <img src={selectedFile.data} className="w-full h-full object-cover" /> : <div className="flex flex-col items-center justify-center h-full text-blue-500"><Film className="w-10 h-10 mb-2" /><p className="text-xs font-bold">Footage Loaded</p></div>}
                                    <div className="absolute top-2 right-2 bg-black/50 p-1 rounded-full text-white cursor-pointer z-20" onClick={(e) => { e.preventDefault(); setSelectedFile(null); }}>
                                        <div className="w-4 h-4 flex items-center justify-center">x</div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <span className="text-xs font-bold uppercase tracking-wider block">Upload Input</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-card p-6 rounded-3xl shadow-card border border-border">
                        <label className="block text-xs font-bold text-muted-foreground uppercase mb-4 tracking-widest">Director's Prompt</label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-muted/50 border border-border rounded-2xl p-4 h-32 focus:ring-2 focus:ring-primary outline-none resize-none mb-6 font-serif italic placeholder:not-italic"
                            placeholder={mode === 'generate' ? "Describe the motion: 'A futuristic city breathing at sunset...'" : "Describe what to extract: 'Summarize the key events...'"}
                        />
                        
                        {mode === 'generate' && (
                             <div className="mb-8">
                                <label className="block text-xs font-bold text-muted-foreground uppercase mb-3 tracking-widest">Frame Ratio</label>
                                <div className="flex bg-muted p-1 rounded-xl">
                                    <button onClick={() => setAspectRatio('16:9')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${aspectRatio === '16:9' ? 'bg-background shadow' : ''}`}>16:9</button>
                                    <button onClick={() => setAspectRatio('9:16')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${aspectRatio === '9:16' ? 'bg-background shadow' : ''}`}>9:16</button>
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={handleAction}
                            disabled={loading || (mode === 'analyze' && !selectedFile)}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-3 disabled:opacity-50 transition-all active:scale-95"
                        >
                            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> {loadingText}</> : mode === 'analyze' ? <><ScanEye className="w-5 h-5" /> Initiate Scan</> : <><Sparkles className="w-5 h-5" /> Generate Sequence</>}
                        </button>
                    </div>
                </div>

                {/* Preview */}
                <div className={`lg:col-span-2 rounded-3xl overflow-hidden flex items-center justify-center min-h-[400px] border ${analysisResult ? 'bg-card p-8 items-start' : 'bg-black shadow-2xl'} relative`}>
                    {loading && (
                        <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-white z-20">
                            <Loader2 className="w-16 h-16 animate-spin mb-4 text-blue-500" />
                            <p className="font-bold uppercase tracking-widest">{loadingText}</p>
                            <p className="text-xs text-slate-400 mt-2">Computing temporal vectors...</p>
                        </div>
                    )}
                    
                    {analysisResult ? (
                         <div className="w-full h-full overflow-y-auto max-h-[500px] pr-2 scrollbar-hide">
                            <h3 className="font-bold text-lg mb-4 flex items-center gap-2 border-b pb-4"><ScanEye className="w-5 h-5 text-blue-600" /> Temporal Scan Report</h3>
                            <div className="prose prose-slate dark:prose-invert max-w-none">
                                <p className="whitespace-pre-wrap text-muted-foreground leading-loose">{analysisResult}</p>
                            </div>
                        </div>
                    ) : resultUri ? (
                        <div className="w-full h-full flex flex-col">
                            <video src={resultUri} controls autoPlay loop className="flex-1 w-full h-full object-contain bg-black" />
                            <div className="bg-slate-900 p-4 flex justify-end gap-3">
                                <a href={resultUri} download="legacy_motion.mp4" className="bg-slate-800 text-white px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2 hover:bg-slate-700"><MonitorPlay className="w-4 h-4" /> Export MP4</a>
                                <button onClick={handleSaveToJournal} disabled={saving} className="bg-white text-slate-900 px-6 py-2 rounded-full font-bold text-sm flex items-center gap-2 hover:bg-slate-200">
                                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookPlus className="w-4 h-4" />} 
                                    Add to Vault
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-slate-600">
                            <MonitorPlay className="w-12 h-12 mx-auto mb-4 opacity-20" />
                            <p className="font-bold uppercase tracking-widest text-xs">Visual Output Buffer</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VeoStudio;
