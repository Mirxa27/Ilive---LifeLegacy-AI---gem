
import React, { useEffect, useState, useRef, Suspense, useMemo } from 'react';
import { Mic, MicOff, Settings, Plus, Upload, Loader2, ArrowLeft, Activity, X, Wand2, Sparkles, User, Box, MonitorPlay, ScanFace, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LiveClient } from '../services/geminiService';
import { ElevenLabsService } from '../services/elevenLabsService';
import StorageService, { PersonaTrainingService } from '../services/storageService';
import { UserProfileData, ElevenLabsVoice } from '../types';
import { Button } from './ui';

// --- 3D IMPORTS ---
import { Canvas, useFrame, useGraph } from '@react-three/fiber';
import { useGLTF, Environment, Float, ContactShadows, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

declare var Toastify: any;

// --- CONSTANTS ---
// Updated to a known stable demo model ID (Generic Masculine) to fix 404s
const DEFAULT_AVATAR = "https://models.readyplayer.me/634f664082c3c242e2069792.glb"; 
const RPM_SUBDOMAIN = "demo"; // Replace with your RPM subdomain for production

// --- 3D AVATAR COMPONENT ---
const AvatarModel: React.FC<{ url: string, volume: number, isTalking: boolean }> = ({ url, volume, isTalking }) => {
    const { scene } = useGLTF(url);
    const { nodes } = useGraph(scene);
    
    // Smooth volume for lip sync
    const currentVolume = useRef(0);
    const blinkTimer = useRef(0);

    useEffect(() => {
        scene.traverse((child: any) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material.name.includes('Skin') || child.material.name.includes('Head')) {
                    child.material.roughness = 0.45;
                    child.material.envMapIntensity = 1.0;
                }
            }
        });
    }, [scene, url]);

    useFrame((state, delta) => {
        // Map volume (0-200) to morph target influence (0-1)
        const targetMouthOpen = isTalking ? THREE.MathUtils.mapLinear(Math.min(volume, 150), 0, 150, 0, 0.8) : 0;
        currentVolume.current = THREE.MathUtils.damp(currentVolume.current, targetMouthOpen, 15, delta);
        
        scene.traverse((child: any) => {
            if (child.morphTargetDictionary && child.morphTargetInfluences) {
                const visemeIndex = child.morphTargetDictionary['viseme_aa'];
                const mouthOpenIndex = child.morphTargetDictionary['mouthOpen'];
                
                const index = visemeIndex !== undefined ? visemeIndex : mouthOpenIndex;
                
                if (index !== undefined) {
                    child.morphTargetInfluences[index] = currentVolume.current;
                }
                
                // Realistic Blinking
                blinkTimer.current -= delta;
                const blinkIndex = child.morphTargetDictionary['eyesClosed'];
                if (blinkIndex !== undefined) {
                    if (blinkTimer.current <= 0) {
                        blinkTimer.current = Math.random() * 3 + 2;
                        child.morphTargetInfluences[blinkIndex] = 1;
                    } else {
                        child.morphTargetInfluences[blinkIndex] = THREE.MathUtils.lerp(child.morphTargetInfluences[blinkIndex], 0, 0.15);
                    }
                }
            }
        });

        // Head Tracking
        const mouse = state.mouse;
        const headBone = scene.getObjectByName('Head');
        const neckBone = scene.getObjectByName('Neck');
        const spineBone = scene.getObjectByName('Spine2');

        if (headBone) {
            const targetX = -mouse.y * 0.2;
            const targetY = mouse.x * 0.3;

            headBone.rotation.y = THREE.MathUtils.lerp(headBone.rotation.y, targetY * 0.5, 0.1);
            headBone.rotation.x = THREE.MathUtils.lerp(headBone.rotation.x, targetX * 0.5, 0.1);

            if (neckBone) {
                neckBone.rotation.y = THREE.MathUtils.lerp(neckBone.rotation.y, targetY * 0.3, 0.1);
                neckBone.rotation.x = THREE.MathUtils.lerp(neckBone.rotation.x, targetX * 0.3, 0.1);
            }
            if (spineBone) {
                spineBone.rotation.y = THREE.MathUtils.lerp(spineBone.rotation.y, targetY * 0.2, 0.1);
            }
        }
    });

    return <primitive object={scene} position={[0, -1.7, 0]} scale={1.1} />;
};

interface LiveAvatarProps {
    userProfile?: UserProfileData;
}

const LiveAvatar: React.FC<LiveAvatarProps> = ({ userProfile }) => {
    // --- STATE ---
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [transcript, setTranscript] = useState<{user: string, model: string}>({ user: '', model: '' });
    
    // Split volume state for better feedback
    const [volumes, setVolumes] = useState({ input: 0, output: 0 });
    
    const [mode, setMode] = useState<'orb' | 'avatar'>('avatar');
    
    // Avatar State
    const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR);
    const [showScanner, setShowScanner] = useState(false);
    const [isLoadingAvatar, setIsLoadingAvatar] = useState(false);

    const clientRef = useRef<LiveClient | null>(null);
    const sessionTranscriptRef = useRef<string>("");
    const currentTurnRef = useRef<{ user: string, model: string }>({ user: '', model: '' });
    const animationFrameRef = useRef<number>(0);
    const textBufferRef = useRef<string>("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Voice State
    const [showVoiceMenu, setShowVoiceMenu] = useState(false);
    const [showCloneModal, setShowCloneModal] = useState(false);
    const [elevenVoices, setElevenVoices] = useState<ElevenLabsVoice[]>([]);
    const [cloneName, setCloneName] = useState('');
    const [cloneDesc, setCloneDesc] = useState('');
    const [cloneFiles, setCloneFiles] = useState<File[]>([]);
    const [cloningLoading, setCloningLoading] = useState(false);
    const [voiceProvider, setVoiceProvider] = useState<'gemini' | 'elevenlabs'>('gemini');
    const [selectedVoiceId, setSelectedVoiceId] = useState('Zephyr');
    const [elevenKey, setElevenKey] = useState('');

    // --- INITIALIZATION ---
    useEffect(() => {
        const key = StorageService.Integrations.getElevenLabsKey();
        setElevenKey(key);
        if (key) fetchElevenVoices(key);

        const savedAvatar = localStorage.getItem('user_avatar_url');
        if (savedAvatar) setAvatarUrl(savedAvatar);

        if (userProfile?.voicePreference) {
            setVoiceProvider(userProfile.voicePreference.provider);
            setSelectedVoiceId(userProfile.voicePreference.voiceId);
        }
    }, [userProfile]);

    // --- FACE SCANNER LOGIC ---
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            const data = event.data;
            if (typeof data === 'string') {
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.source === 'readyplayerme') {
                        processRpmEvent(parsed);
                    }
                } catch (e) { }
            } else if (data?.source === 'readyplayerme') {
                processRpmEvent(data);
            }
        };

        const processRpmEvent = (data: any) => {
            if (data.eventName === 'v1.avatar.exported') {
                const newUrl = data.data.url;
                setAvatarUrl(newUrl);
                localStorage.setItem('user_avatar_url', newUrl);
                setShowScanner(false);
                setIsLoadingAvatar(true);
                setTimeout(() => setIsLoadingAvatar(false), 2000);
                if (typeof Toastify !== 'undefined') Toastify({ text: "Neural Avatar Synthesized", style: { background: "#10b981" } }).showToast();
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    const fetchElevenVoices = async (key: string) => {
        try {
            const voices = await ElevenLabsService.getVoices(key);
            setElevenVoices(voices);
        } catch (e) { console.error("Failed to fetch voices", e); }
    };

    // --- VOICE CLONING ---
    const handleCloneFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) setCloneFiles(prev => [...prev, ...Array.from(e.target.files || [])]);
    };

    const handleCloneVoice = async () => {
        if (!cloneName || cloneFiles.length === 0) return;
        setCloningLoading(true);
        try {
            const result = await ElevenLabsService.cloneVoice(elevenKey, cloneName, cloneDesc, cloneFiles);
            await fetchElevenVoices(elevenKey);
            if (result && result.voice_id) {
                setVoiceProvider('elevenlabs');
                setSelectedVoiceId(result.voice_id);
            }
            setShowCloneModal(false);
            setCloneName(''); setCloneDesc(''); setCloneFiles([]);
            setShowVoiceMenu(false); 
            if (typeof Toastify !== 'undefined') Toastify({ text: "Voice Cloned!", style: { background: "#10b981" } }).showToast();
        } catch (e: any) {
             if (typeof Toastify !== 'undefined') Toastify({ text: e.message, style: { background: "#ef4444" } }).showToast();
        } finally { setCloningLoading(false); }
    };

    // --- AUDIO & VOLUME ---
    const updateVolume = () => {
        if (clientRef.current && isConnected) {
            const vol = clientRef.current.getVolume();
            setVolumes(prev => ({
                input: prev.input + (vol.input - prev.input) * 0.3,
                output: prev.output + (vol.output - prev.output) * 0.3
            }));
        } else {
            setVolumes(prev => ({
                input: Math.max(0, prev.input - 5),
                output: Math.max(0, prev.output - 5)
            }));
        }
        if (isConnected || volumes.input > 0 || volumes.output > 0) {
            animationFrameRef.current = requestAnimationFrame(updateVolume);
        }
    };

    const processExternalTTS = async (textChunk: string) => {
        textBufferRef.current += textChunk;
        const sentenceRegex = /(.+?[.!?])\s+/;
        let match = textBufferRef.current.match(sentenceRegex);
        while (match) {
            const sentence = match[1].trim();
            textBufferRef.current = textBufferRef.current.substring(match[0].length);
            if (sentence && elevenKey && selectedVoiceId) {
                try {
                    const audioBlob = await ElevenLabsService.textToSpeech(elevenKey, selectedVoiceId, sentence);
                    if (clientRef.current) await clientRef.current.playExternalAudio(audioBlob);
                } catch (e) { console.error("TTS Error", e); }
            }
            match = textBufferRef.current.match(sentenceRegex);
        }
    };

    // --- GEMINI CONNECTION ---
    const buildSystemInstruction = () => {
        if (!userProfile) return "You are a warm, engaging biographer.";
        const trainingData = PersonaTrainingService.getAllResponses();
        const deepContext = trainingData.length > 0 
            ? trainingData.map(t => `Q: ${t.question} -> A: ${t.answer}`).join('\n')
            : "No deep training available.";
        const family = StorageService.Family.getAll().map(f => `${f.name} (${f.relation})`).join(', ');
        return `
        SYSTEM: You are the AI Biographer and Digital Twin of ${userProfile.name}.
        GOAL: Interview the user to extract memories, OR represent the user's persona based on training.
        CONTEXT: Bio: ${userProfile.bio}. Family: ${family}.
        DEEP TRAINING: ${deepContext}
        STYLE: Be warm, patient, and deeply curious.
        `;
    };

    const toggleConnection = async () => {
        if (isConnected) {
            await disconnectAndSave();
        } else {
            setIsConnecting(true);
            try {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                const ctx = new AudioContextClass();
                await ctx.resume();
                ctx.close();

                sessionTranscriptRef.current = ""; 
                textBufferRef.current = ""; 
                currentTurnRef.current = { user: '', model: '' };
                
                const client = new LiveClient(({ userText, modelText, turnComplete }) => {
                    setTranscript(prev => {
                        // Update current turn buffer
                        if (userText) currentTurnRef.current.user = userText;
                        if (modelText) currentTurnRef.current.model = modelText;
                        
                        return { 
                            user: userText || prev.user, 
                            model: modelText || prev.model 
                        };
                    });

                    // Commit to permanent record only on turn completion to avoid duplicates
                    if (turnComplete) {
                        if (currentTurnRef.current.user) {
                            sessionTranscriptRef.current += `User: ${currentTurnRef.current.user}\n`;
                            currentTurnRef.current.user = ''; // Reset for next turn
                        }
                        if (currentTurnRef.current.model) {
                            sessionTranscriptRef.current += `AI: ${currentTurnRef.current.model}\n\n`;
                            currentTurnRef.current.model = ''; // Reset for next turn
                        }
                    }
                });

                const isElevenLabs = voiceProvider === 'elevenlabs' && !!elevenKey;
                await client.connect({
                    systemInstruction: buildSystemInstruction(),
                    voiceName: isElevenLabs ? 'Zephyr' : (selectedVoiceId || 'Zephyr'), 
                    suppressPlayback: isElevenLabs, 
                    onTextOutputChunk: isElevenLabs ? processExternalTTS : undefined
                });

                clientRef.current = client;
                setIsConnected(true);
                updateVolume(); 
            } catch (error: any) {
                console.error("Failed to connect", error);
                if (typeof Toastify !== 'undefined') {
                    Toastify({ 
                        text: error.message || "Connection failed. Check mic access.", 
                        style: { background: "#ef4444" },
                        duration: 5000 
                    }).showToast();
                }
                setIsConnected(false);
            } finally { setIsConnecting(false); }
        }
    };

    const disconnectAndSave = async () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (clientRef.current) await clientRef.current.disconnect();
        
        setIsConnected(false);
        clientRef.current = null;
        setVolumes({ input: 0, output: 0 });

        // Flush any remaining partial turns to transcript
        if (currentTurnRef.current.user) sessionTranscriptRef.current += `User: ${currentTurnRef.current.user}\n`;
        if (currentTurnRef.current.model) sessionTranscriptRef.current += `AI: ${currentTurnRef.current.model}\n`;

        if (sessionTranscriptRef.current.length > 50) {
            StorageService.Journal.add({
                id: Date.now().toString(),
                title: `Live Interview: ${new Date().toLocaleTimeString()}`,
                content: sessionTranscriptRef.current,
                date: new Date().toLocaleDateString(),
                timestamp: Date.now()
            });
            if (typeof Toastify !== 'undefined') Toastify({ text: "Interview archived to Journal", style: { background: "#10b981" } }).showToast();
        } else {
            if (typeof Toastify !== 'undefined') Toastify({ text: "Session too short to save.", style: { background: "#f59e0b" } }).showToast();
        }
    };

    // --- VISUAL CALCULATIONS ---
    // Use maximum of input/output for visual flare so it reacts to both
    const activeVolume = Math.max(volumes.input, volumes.output);
    const coreScale = 1 + (activeVolume / 255) * 1.5;
    const glowOpacity = Math.min(0.2 + (activeVolume / 255) * 0.8, 1);
    const ringSpeed = isConnected ? (activeVolume > 10 ? 2 : 10) : 20;

    const MotionDiv = motion.div as any;

    return (
        <div className="relative h-[calc(100dvh-140px)] flex flex-col justify-between bg-[#020617] rounded-[3rem] overflow-hidden shadow-2xl border border-white/10 group">
            
            {/* --- BACKGROUND LAYERS --- */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.08)_0%,transparent_50%)] animate-pulse-slow pointer-events-none"></div>
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05]"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-[#020617]/80"></div>
            </div>

            {/* --- HEADER --- */}
            <div className="relative z-20 px-8 py-8 flex justify-between items-center bg-gradient-to-b from-black/60 to-transparent backdrop-blur-[2px]">
                <div className="flex items-center gap-4">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${isConnected ? 'bg-red-500/10 border-red-500/30' : 'bg-slate-800/50 border-white/10'}`}>
                        <div className={`w-2 h-2 rounded-full shadow-[0_0_10px_currentColor] transition-colors duration-500 ${isConnected ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`}></div>
                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isConnected ? 'text-red-400' : 'text-slate-400'}`}>
                            {isConnected ? 'LIVE' : 'OFFLINE'}
                        </span>
                    </div>
                    {/* Mode Toggle */}
                    <div className="flex bg-white/5 rounded-full p-1 border border-white/5">
                        <button onClick={() => setMode('avatar')} className={`p-2 rounded-full transition-all ${mode === 'avatar' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'}`}>
                            <User className="w-4 h-4" />
                        </button>
                        <button onClick={() => setMode('orb')} className={`p-2 rounded-full transition-all ${mode === 'orb' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'}`}>
                            <Box className="w-4 h-4" />
                        </button>
                    </div>
                </div>
                
                <div className="flex gap-2">
                    {mode === 'avatar' && (
                        <button 
                            onClick={() => setShowScanner(true)}
                            disabled={isConnected}
                            className="flex items-center gap-2 px-4 py-3 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 hover:text-indigo-300 transition-all text-xs font-bold uppercase tracking-wider backdrop-blur-md"
                        >
                            <ScanFace className="w-4 h-4" />
                            <span className="hidden md:inline">Scan Face</span>
                        </button>
                    )}
                    <button 
                        onClick={() => setShowVoiceMenu(!showVoiceMenu)}
                        disabled={isConnected || isConnecting}
                        className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition-all backdrop-blur-md active:scale-95 disabled:opacity-30"
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* --- MAIN VISUALIZER AREA --- */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center min-h-0">
                
                {mode === 'avatar' ? (
                    // --- 3D AVATAR MODE ---
                    <div className="w-full h-full relative">
                        <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0, 3], fov: 30 }}>
                            <Suspense fallback={null}>
                                <PerspectiveCamera makeDefault position={[0, 0, 3.2]} fov={35} />
                                <Environment preset="city" />
                                
                                {/* Cinematic Lighting */}
                                <ambientLight intensity={0.5} />
                                <spotLight position={[5, 10, 5]} angle={0.2} penumbra={1} intensity={1.5} castShadow shadow-bias={-0.0001} />
                                <pointLight position={[-5, 5, 5]} intensity={1} color="#38bdf8" />
                                <pointLight position={[5, -5, 5]} intensity={1} color="#f59e0b" />
                                <spotLight position={[0, 5, -5]} intensity={5} color="#ffffff" angle={0.5} penumbra={1} />
                                
                                <Float speed={2} rotationIntensity={0.1} floatIntensity={0.2}>
                                    {/* Pass only OUTPUT volume to avatar for lip sync */}
                                    <AvatarModel key={avatarUrl} url={avatarUrl} volume={volumes.output} isTalking={volumes.output > 5} />
                                </Float>
                                
                                <ContactShadows resolution={1024} scale={10} blur={2} opacity={0.5} far={10} color="#000000" />
                            </Suspense>
                            <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 2.5} />
                        </Canvas>
                        
                        {(isLoadingAvatar) && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
                                <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                                <p className="text-white font-serif text-lg animate-pulse">Synthesizing Neural Mesh...</p>
                            </div>
                        )}
                    </div>
                ) : (
                    // --- BIO-ORB MODE ---
                    <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
                        <MotionDiv 
                            animate={{ rotate: 360 }}
                            transition={{ duration: ringSpeed, repeat: Infinity, ease: "linear" }}
                            className={`absolute inset-0 rounded-full border border-dashed transition-all duration-1000 ${isConnected ? 'border-sky-500/30 opacity-100' : 'border-slate-800 opacity-30'}`}
                        />
                        <MotionDiv 
                            animate={{ rotate: -360 }}
                            transition={{ duration: ringSpeed * 1.5, repeat: Infinity, ease: "linear" }}
                            className={`absolute inset-8 rounded-full border border-dotted transition-all duration-1000 ${isConnected ? 'border-sky-400/20 opacity-100' : 'border-slate-800 opacity-20'}`}
                        />

                        <div className="relative z-10">
                            <div 
                                className="absolute inset-0 rounded-full bg-sky-500 blur-3xl transition-opacity duration-75"
                                style={{ opacity: glowOpacity, transform: `scale(${coreScale * 1.5})` }}
                            ></div>
                            
                            <MotionDiv 
                                className={`w-32 h-32 rounded-full relative flex items-center justify-center shadow-2xl transition-all duration-300 ${isConnected ? 'bg-gradient-to-br from-cyan-300 via-sky-600 to-blue-900' : 'bg-slate-900 border border-white/10'}`}
                                style={{ scale: coreScale }}
                            >
                                <div className="absolute inset-0 rounded-full bg-black/10 backdrop-blur-[1px]"></div>
                                {!isConnected && !isConnecting && <MicOff className="w-10 h-10 text-slate-700" />}
                                {isConnecting && <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />}
                            </MotionDiv>
                        </div>
                    </div>
                )}

                {/* --- TRANSCRIPT SUBTITLES --- */}
                <div className="absolute bottom-4 px-8 w-full max-w-2xl text-center min-h-[80px] flex items-center justify-center pointer-events-none z-30">
                    <AnimatePresence mode="wait">
                        <MotionDiv 
                            key={transcript.model || 'waiting'}
                            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
                            className="bg-black/60 backdrop-blur-md px-8 py-5 rounded-3xl border border-white/10 shadow-2xl"
                        >
                            <p className={`font-medium text-lg md:text-xl leading-relaxed transition-colors duration-500 ${isConnected ? 'text-sky-100' : 'text-slate-500'}`}>
                                {isConnecting ? "Establishing Neural Handshake..." : 
                                 isConnected ? (transcript.model || "Listening...") : 
                                 "Initialize sequence to begin archival."}
                            </p>
                        </MotionDiv>
                    </AnimatePresence>
                </div>
            </div>

            {/* --- FOOTER CONTROLS --- */}
            <div className="relative z-20 px-8 py-10 flex justify-center">
                <Button
                    onClick={toggleConnection}
                    disabled={isConnecting}
                    className={`h-20 px-10 rounded-full font-black text-sm uppercase tracking-[0.2em] shadow-[0_0_50px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all flex items-center gap-4 group overflow-hidden relative border ${
                        isConnected 
                        ? 'bg-red-500/10 text-red-500 border-red-500/50 hover:bg-red-500 hover:text-white' 
                        : 'bg-white text-slate-950 border-white hover:scale-105 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]'
                    }`}
                >
                    <div className={`absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none`}></div>
                    {isConnected ? (
                        <>
                            <span className="relative z-10">End Session</span>
                            <Activity className="w-5 h-5 relative z-10" />
                        </>
                    ) : (
                        <>
                            <MonitorPlay className="w-5 h-5 relative z-10" />
                            <span className="relative z-10">Start Interview</span>
                        </>
                    )}
                </Button>
            </div>

            {/* --- SCANNER MODAL --- */}
            <AnimatePresence>
                {showScanner && (
                    <MotionDiv 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="absolute inset-0 z-[100] bg-black flex flex-col"
                    >
                        <div className="flex justify-between items-center p-6 bg-slate-900 border-b border-white/10">
                            <div className="flex items-center gap-3">
                                <ScanFace className="w-6 h-6 text-indigo-500" />
                                <h3 className="text-xl font-bold text-white">Neural Face Scanner</h3>
                            </div>
                            <button onClick={() => setShowScanner(false)} className="p-2 hover:bg-white/10 rounded-full text-white"><X className="w-6 h-6" /></button>
                        </div>
                        <div className="flex-1 relative bg-slate-900">
                            <iframe
                                id="rpm-frame"
                                className="w-full h-full border-0"
                                src={`https://${RPM_SUBDOMAIN}.readyplayer.me/avatar?frameApi`}
                                allow="camera *; microphone *"
                                title="Avatar Creator"
                            />
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>

            {/* --- SETTINGS MODAL (Voice) --- */}
            <AnimatePresence>
                {showVoiceMenu && (
                    <MotionDiv 
                        initial={{ opacity: 0, x: 300 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 300 }}
                        className="absolute top-0 right-0 bottom-0 w-full md:w-[400px] z-50 bg-[#0f172a]/95 backdrop-blur-2xl border-l border-white/10 p-6 flex flex-col shadow-2xl"
                    >
                        <div className="flex justify-between items-center mb-8">
                            <h3 className="text-xl font-bold text-white font-serif">Neural Synthesis</h3>
                            <button onClick={() => setShowVoiceMenu(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors text-white"><X className="w-5 h-5" /></button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto space-y-8 scrollbar-hide">
                            <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Gemini Core</p>
                                <div className="grid grid-cols-2 gap-3">
                                    {['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir'].map(v => (
                                        <button 
                                            key={v}
                                            onClick={() => { setVoiceProvider('gemini'); setSelectedVoiceId(v); setShowVoiceMenu(false); }}
                                            className={`p-4 rounded-xl text-left border transition-all ${voiceProvider === 'gemini' && selectedVoiceId === v ? 'bg-sky-500 text-white border-sky-400' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
                                        >
                                            <span className="font-bold text-sm block">{v}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {elevenKey && (
                                <div>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Cloned Identities</p>
                                    <div className="space-y-3">
                                        {elevenVoices.map(v => (
                                            <button 
                                                key={v.voice_id}
                                                onClick={() => { setVoiceProvider('elevenlabs'); setSelectedVoiceId(v.voice_id); setShowVoiceMenu(false); }}
                                                className={`w-full p-4 rounded-xl text-left border flex justify-between items-center transition-all ${voiceProvider === 'elevenlabs' && selectedVoiceId === v.voice_id ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
                                            >
                                                <span className="font-bold text-sm">{v.name}</span>
                                                <div className="w-2 h-2 bg-indigo-400 rounded-full shadow-[0_0_8px_currentColor]"></div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {elevenKey ? (
                                <button onClick={() => { setShowCloneModal(true); setShowVoiceMenu(false); }} className="w-full py-5 border-2 border-dashed border-white/10 rounded-xl text-slate-400 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white/5 hover:text-white transition-all">
                                    <Plus className="w-4 h-4" /> Train New Identity
                                </button>
                            ) : (
                                <div className="p-5 bg-amber-900/20 border border-amber-500/20 rounded-xl text-amber-500 text-xs font-medium text-center">
                                    Configure ElevenLabs to enable cloning.
                                </div>
                            )}
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>

            {/* --- CLONE MODAL --- */}
            <AnimatePresence>
                {showCloneModal && (
                    <MotionDiv 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/80 backdrop-blur-xl z-[60] flex items-center justify-center p-8"
                    >
                        <div className="bg-[#0f172a] border border-white/10 shadow-2xl rounded-[2rem] max-w-2xl w-full p-10 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-12 opacity-[0.03] text-white">
                                <Sparkles className="w-48 h-48" />
                            </div>
                            <div className="flex justify-between items-center mb-10">
                                <div>
                                    <h3 className="text-3xl font-bold text-white font-serif tracking-tight">Identity Clone</h3>
                                    <p className="text-slate-400 mt-2 text-sm">Create a digital replication of your vocal timbre.</p>
                                </div>
                                <button onClick={() => setShowCloneModal(false)} className="p-3 hover:bg-white/10 rounded-full transition-colors text-white"><X className="w-6 h-6" /></button>
                            </div>
                            <div className="space-y-6">
                                <input type="text" value={cloneName} onChange={(e) => setCloneName(e.target.value)} className="w-full bg-black/30 border border-white/10 rounded-xl px-6 py-4 text-white placeholder:text-slate-600 outline-none focus:border-sky-500 transition-all" placeholder="Identity Label" />
                                <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-white/10 rounded-xl p-10 text-center cursor-pointer hover:border-sky-500 hover:bg-white/5 transition-all group">
                                    <input type="file" multiple onChange={handleCloneFiles} accept="audio/*" className="hidden" ref={fileInputRef} />
                                    <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                        <Upload className="w-8 h-8 text-sky-500" />
                                    </div>
                                    <p className="font-bold text-white">Upload Samples</p>
                                    <p className="text-xs text-slate-500 mt-2">5-10 minutes of clear speech.</p>
                                    {cloneFiles.length > 0 && <p className="mt-4 text-sky-400 font-bold uppercase text-xs tracking-widest">{cloneFiles.length} Samples Staged</p>}
                                </div>
                                <Button onClick={handleCloneVoice} disabled={cloningLoading || !cloneName || cloneFiles.length === 0} className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-4 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                                    {cloningLoading ? <Loader2 className="animate-spin w-6 h-6" /> : <><Wand2 className="w-5 h-5" /> Initialize Clone</>}
                                </Button>
                            </div>
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LiveAvatar;
