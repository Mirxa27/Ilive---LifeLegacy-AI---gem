import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, RotateCcw, Check, Loader2, ScanFace, Sparkles, AlertCircle } from 'lucide-react';
import { generate3DAvatarFromImage } from '../services/geminiService';

declare var Toastify: any;

interface AvatarScannerProps {
    onComplete: (avatarUrl: string) => void;
    onCancel: () => void;
}

const AvatarScanner: React.FC<AvatarScannerProps> = ({ onComplete, onCancel }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [status, setStatus] = useState('Align your face within the frame');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        startCamera();
        return () => stopCamera();
    }, []);

    const startCamera = async () => {
        setError(null);
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    facingMode: 'user',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                } 
            });
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err: any) {
            console.error("Camera Error:", err);
            let errorMessage = "Could not access camera.";
            
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                errorMessage = "Camera permission denied. Please allow access in your browser settings.";
            } else if (err.name === 'NotFoundError') {
                errorMessage = "No camera device found.";
            } else if (err.name === 'NotReadableError') {
                errorMessage = "Camera is currently in use by another app.";
            } else if (err.name === 'OverconstrainedError') {
                errorMessage = "Camera does not meet the requirements.";
            }

            setError(errorMessage);
            if (typeof Toastify !== 'undefined') {
                Toastify({ text: errorMessage, style: { background: "#ef4444" } }).showToast();
            }
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
    };

    const capture = () => {
        if (!videoRef.current) return;
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            // Flip context horizontally if we want to match the mirrored video
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(videoRef.current, 0, 0);
            const dataUrl = canvas.toDataURL('image/png');
            setCapturedImage(dataUrl);
            stopCamera(); 
        }
    };

    const retake = () => {
        setCapturedImage(null);
        setError(null);
        startCamera();
    };

    const processCapture = async () => {
        if (!capturedImage) return;
        setIsProcessing(true);
        setError(null);
        
        try {
            setStatus('Analyzing facial structure...');
            const base64 = capturedImage.split(',')[1];
            
            // Artificial delay for UX
            await new Promise(r => setTimeout(r, 800));

            setStatus('Constructing 3D Persona...');
            const avatarUrl = await generate3DAvatarFromImage(base64);
            
            onComplete(avatarUrl);
        } catch (error: any) {
            console.error(error);
            setError(error.message || "Generation failed. Please try again.");
            setIsProcessing(false);
            if (typeof Toastify !== 'undefined') {
                Toastify({ text: error.message || "Generation failed", style: { background: "#ef4444" } }).showToast();
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center p-4 animate-fade-in">
            <div className="relative w-full max-w-lg bg-black rounded-3xl overflow-hidden shadow-2xl border border-slate-700 aspect-[3/4] md:aspect-video flex flex-col">
                
                {/* Close Button */}
                <button 
                    onClick={onCancel}
                    className="absolute top-4 right-4 z-50 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full backdrop-blur-md transition-colors"
                >
                    <X className="w-6 h-6" />
                </button>

                {/* Main Viewport */}
                <div className="relative flex-1 bg-slate-800 flex items-center justify-center overflow-hidden">
                    {capturedImage ? (
                        <img 
                            src={capturedImage} 
                            alt="Captured" 
                            className="w-full h-full object-cover" 
                        />
                    ) : (
                        <video 
                            ref={videoRef} 
                            autoPlay 
                            playsInline 
                            className="w-full h-full object-cover transform scale-x-[-1]" 
                        />
                    )}

                    {/* Scanning Overlay */}
                    {!capturedImage && !error && (
                        <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute inset-0 border-[40px] border-black/30 backdrop-blur-sm mask-image-gradient"></div>
                            <div className="absolute inset-12 border-2 border-white/30 rounded-3xl">
                                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-brand-500 rounded-tl-xl"></div>
                                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-brand-500 rounded-tr-xl"></div>
                                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-brand-500 rounded-bl-xl"></div>
                                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-brand-500 rounded-br-xl"></div>
                            </div>
                            {/* Scanning Beam */}
                            <div className="absolute left-0 right-0 h-1 bg-brand-500/80 shadow-[0_0_15px_rgba(14,165,233,0.8)] animate-scan top-1/2 -translate-y-1/2"></div>
                        </div>
                    )}

                    {/* Loading / Processing Overlay */}
                    {isProcessing && (
                        <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-white z-20 p-8 text-center">
                            <div className="w-20 h-20 relative mb-6">
                                <div className="absolute inset-0 border-4 border-brand-500/30 rounded-full"></div>
                                <div className="absolute inset-0 border-4 border-t-brand-500 rounded-full animate-spin"></div>
                                <Sparkles className="absolute inset-0 m-auto w-8 h-8 text-brand-400 animate-pulse" />
                            </div>
                            <h3 className="text-2xl font-bold font-serif mb-2">{status}</h3>
                            <p className="text-slate-400 text-sm max-w-xs">Using Gemini Vision to map facial landmarks and generating stylized 3D mesh...</p>
                        </div>
                    )}

                    {/* Error Overlay */}
                    {error && (
                        <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-white z-10 p-6 text-center">
                            <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                            <h3 className="text-xl font-bold mb-2">Scanner Error</h3>
                            <p className="text-slate-400 mb-6">{error}</p>
                            {!capturedImage && (
                                <button onClick={startCamera} className="bg-white text-slate-900 px-6 py-2 rounded-full font-bold">
                                    Retry Camera
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Controls Bar */}
                <div className="bg-black text-white p-6 flex flex-col items-center">
                    {!isProcessing && (
                        <>
                            <p className="text-slate-400 text-sm font-medium mb-6 uppercase tracking-wider">
                                {capturedImage ? 'Review Capture' : 'Position face in frame'}
                            </p>
                            
                            <div className="flex items-center gap-8">
                                {capturedImage ? (
                                    <>
                                        <button 
                                            onClick={retake}
                                            className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center text-white hover:bg-slate-700 transition-colors border border-slate-600"
                                            title="Retake"
                                        >
                                            <RotateCcw className="w-6 h-6" />
                                        </button>
                                        <button 
                                            onClick={processCapture}
                                            className="w-20 h-20 rounded-full bg-brand-600 flex items-center justify-center text-white hover:bg-brand-500 transition-all shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:scale-105"
                                            title="Generate Avatar"
                                        >
                                            <Check className="w-10 h-10" />
                                        </button>
                                    </>
                                ) : (
                                    <button 
                                        onClick={capture}
                                        className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center p-1 hover:scale-105 transition-transform"
                                    >
                                        <div className="w-full h-full bg-white rounded-full"></div>
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AvatarScanner;