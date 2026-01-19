
export enum ViewState {
  LANDING = 'LANDING',
  ONBOARDING = 'ONBOARDING',
  HOME = 'HOME',
  DIGITAL_SELF = 'DIGITAL_SELF',
  JOURNAL = 'JOURNAL',
  PROFILE = 'PROFILE',
  
  // Sub-views (Tools)
  LIVE_AVATAR = 'LIVE_AVATAR',
  VEO_STUDIO = 'VEO_STUDIO',
  IMAGE_STUDIO = 'IMAGE_STUDIO',
  VOICE_STUDIO = 'VOICE_STUDIO',
  CHAT_BOT = 'CHAT_BOT',
  ECHO_CHAMBER = 'ECHO_CHAMBER',
  THERAPY_BOT = 'THERAPY_BOT',
  MEMORY_CAPSULES = 'MEMORY_CAPSULES',
  JOURNAL_MAPS = 'JOURNAL_MAPS',
  LEGACY_EXPLORER = 'LEGACY_EXPLORER',
  LIFE_REVIEW = 'LIFE_REVIEW'
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  groundingUrls?: Array<{uri: string; title: string}>;
}

export interface JournalMedia {
  type: 'image' | 'video' | 'audio';
  source: string; // URL or Base64
  mimeType?: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string;
  location?: {
    lat: number;
    lng: number;
    name: string;
  };
  groundingLinks?: Array<{uri: string; title: string}>;
  timestamp?: number;
  media?: JournalMedia;
}

export interface VeoGeneration {
  id: string;
  prompt: string;
  videoUri?: string;
  status: 'generating' | 'completed' | 'failed';
  timestamp: number;
}

export interface AvatarConfig {
  style: 'minimalist' | 'cartoon' | 'abstract' | 'silhouette';
  color: string;
}

export interface PersonalityProfile {
  archetype: string;
  traits: string[];
  description: string;
  suggestedFeature: ViewState;
  soulManifesto?: string;
}

export interface VoicePreference {
  provider: 'gemini' | 'elevenlabs';
  voiceId: string;
  name: string;
}

export interface SecurityConfig {
  pin?: string;
  enabled: boolean;
}

export interface TrainingResponse {
  phaseId: string;
  promptId: string;
  question: string;
  answer: string;
  timestamp: number;
}

export interface SocialPermissions {
  autoPost: boolean;
  autoReply: boolean;
  mimicStyle: boolean;
}

export interface SocialConnection {
  platform: 'twitter' | 'instagram' | 'linkedin';
  username?: string;
  connected: boolean;
  permissions: SocialPermissions;
  lastSync?: number;
}

export interface SoulMetrics {
  cognitiveFidelity: number;
  emotionalResonance: number;
  linguisticAccuracy: number;
  historicalDepth: number;
}

export interface UserProfileData {
  name: string;
  bio: string;
  avatar?: string;
  email?: string;
  avatarConfig?: AvatarConfig;
  personality?: PersonalityProfile;
  voicePreference?: VoicePreference;
  security?: SecurityConfig;
  trainingResponses?: TrainingResponse[];
  socialConnections?: SocialConnection[];
  soulMetrics?: SoulMetrics;
}

export interface Capsule {
  id: string;
  title: string;
  message: string;
  unlockDate: string;
  recipients: string;
  created: number;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  category: string;
  preview_url: string;
}

export interface FeedItem {
  id: string;
  type: 'journal' | 'capsule' | 'system';
  title: string;
  subtitle: string;
  date: number;
  content?: string;
  icon?: any;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  avatar?: string; // URL or Initials
}

export interface LegacySettings {
  executorEmail: string;
  activationDate: string;
  isEnabled: boolean;
}

// Global window type and JSX Polyfill
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
    webkitAudioContext: typeof AudioContext;
    UnicornStudio?: any;
    Toastify: any;
    VANTA: any;
    THREE: any;
  }

  // Legacy JSX global namespace
  namespace JSX {
    interface IntrinsicElements {
      primitive: any;
      ambientLight: any;
      pointLight: any;
      spotLight: any;
      directionalLight: any;
      group: any;
      mesh: any;
      boxGeometry: any;
      meshStandardMaterial: any;
      // Catch-all
      [elemName: string]: any;
    }
  }

  // React 18+ JSX namespace
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        primitive: any;
        ambientLight: any;
        pointLight: any;
        spotLight: any;
        directionalLight: any;
        group: any;
        mesh: any;
        boxGeometry: any;
        meshStandardMaterial: any;
        // Catch-all
        [elemName: string]: any;
      }
    }
  }
}
