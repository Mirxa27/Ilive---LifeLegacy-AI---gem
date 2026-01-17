
import { UserProfileData, Capsule, JournalEntry, FeedItem, FamilyMember, LegacySettings, TrainingResponse, SoulMetrics, JournalMedia } from '../types';

// Storage Keys
const KEYS = {
  PROFILE: 'ilive_user_profile',
  CAPSULES: 'ilive_capsules',
  JOURNAL: 'ilive_journal_entries',
  ONBOARDED: 'ilive_has_onboarded',
  AUTH_TOKEN: 'ilive_auth_token',
  ELEVENLABS_KEY: 'ilive_elevenlabs_key',
  FAMILY: 'ilive_family_members',
  LEGACY_SETTINGS: 'ilive_legacy_settings',
  TRAINING_DATA: 'ilive_persona_training',
  APP_LOGO: 'ilive_app_logo_ai',
  SOCIAL_HISTORY: 'ilive_social_history'
};

// --- IndexedDB Wrapper for Heavy Media ---
class BlobStore {
    private dbName = 'IliveMediaVault';
    private storeName = 'media_blobs';
    private dbPromise: Promise<IDBDatabase>;

    constructor() {
        this.dbPromise = new Promise((resolve, reject) => {
            if (typeof window === 'undefined' || !window.indexedDB) {
                // Fallback or reject if IDB not available (e.g. server-side rendering context, though unlikely here)
                return; 
            }
            const request = indexedDB.open(this.dbName, 1);
            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName);
                }
            };
            request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
            request.onerror = (event) => reject((event.target as IDBOpenDBRequest).error);
        });
    }

    async save(id: string, blob: Blob | string): Promise<void> {
        try {
            const db = await this.dbPromise;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(this.storeName, 'readwrite');
                const store = tx.objectStore(this.storeName);
                const request = store.put(blob, id);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        } catch (e) {
            console.error("IDB Save Error", e);
        }
    }

    async get(id: string): Promise<Blob | string | undefined> {
        try {
            const db = await this.dbPromise;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(this.storeName, 'readonly');
                const store = tx.objectStore(this.storeName);
                const request = store.get(id);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        } catch (e) {
            console.error("IDB Get Error", e);
            return undefined;
        }
    }

    async delete(id: string): Promise<void> {
        try {
            const db = await this.dbPromise;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(this.storeName, 'readwrite');
                const store = tx.objectStore(this.storeName);
                const request = store.delete(id);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            });
        } catch (e) {
            console.error("IDB Delete Error", e);
        }
    }
}

export const mediaStore = new BlobStore();

// --- UTILS ---

const storage = {
  get: <T>(key: string, defaultValue: T): T => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.error(`Error reading ${key} from storage`, e);
      return defaultValue;
    }
  },
  set: <T>(key: string, value: T): boolean => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      if (e instanceof DOMException && (e.name === 'QuotaExceededError')) {
           window.dispatchEvent(new CustomEvent('storage-quota-exceeded'));
      }
      return false;
    }
  },
  remove: (key: string) => localStorage.removeItem(key)
};

// --- Growth Logic: Fidelity Calculation ---
export const FidelityService = {
    calculateFidelity: (): number => {
        const training = storage.get<TrainingResponse[]>(KEYS.TRAINING_DATA, []).length;
        const journal = storage.get<JournalEntry[]>(KEYS.JOURNAL, []).length;
        const family = storage.get<FamilyMember[]>(KEYS.FAMILY, []).length;
        const profile = storage.get<UserProfileData | null>(KEYS.PROFILE, null);
        
        // Weights: Training (50%), Journal (30%), Family (10%), Profile Completion (10%)
        const tScore = Math.min((training / 12) * 50, 50);
        const jScore = Math.min((journal / 20) * 30, 30);
        const fScore = Math.min((family / 5) * 10, 10);
        const pScore = profile?.avatar && profile?.bio ? 10 : 5;
        
        return Math.round(tScore + jScore + fScore + pScore);
    },
    getSoulMetrics: (): SoulMetrics => {
        const responses = storage.get<TrainingResponse[]>(KEYS.TRAINING_DATA, []);
        const journal = storage.get<JournalEntry[]>(KEYS.JOURNAL, []);
        
        return {
            cognitiveFidelity: Math.min((responses.filter(r => ['cognitive', 'narrative'].includes(r.phaseId)).length / 4) * 100, 100),
            emotionalResonance: Math.min((responses.filter(r => ['emotional', 'relational'].includes(r.phaseId)).length / 4) * 100, 100),
            linguisticAccuracy: Math.min((responses.filter(r => r.phaseId === 'linguistic').length / 3) * 100, 100),
            historicalDepth: Math.min((journal.length / 15) * 100, 100)
        };
    }
};

// --- App Identity Service ---
export const AppIdentityService = {
  getLogo: (): string | null => storage.get<string | null>(KEYS.APP_LOGO, null),
  saveLogo: (logoBase64: string): boolean => storage.set(KEYS.APP_LOGO, logoBase64)
};

// --- Auth Services ---
export const AuthService = {
  isAuthenticated: (): boolean => !!localStorage.getItem(KEYS.AUTH_TOKEN),
  login: (name: string, email: string): boolean => {
    storage.set(KEYS.AUTH_TOKEN, { email, timestamp: Date.now() });
    const currentProfile = ProfileService.getProfile();
    ProfileService.saveProfile({ ...currentProfile, name, email });
    return true;
  },
  logout: () => storage.remove(KEYS.AUTH_TOKEN)
};

// --- App State Services ---
export const AppStateService = {
  isOnboarded: (): boolean => storage.get<boolean>(KEYS.ONBOARDED, false),
  completeOnboarding: (): boolean => storage.set(KEYS.ONBOARDED, true)
};

// --- Profile Services ---
export const ProfileService = {
  getProfile: (): UserProfileData => storage.get<UserProfileData>(KEYS.PROFILE, { name: 'Legacy User', bio: 'Preserving my story.', email: '' }),
  saveProfile: (profile: UserProfileData): boolean => storage.set(KEYS.PROFILE, profile)
};

// --- Family Services ---
export const FamilyService = {
  getAll: (): FamilyMember[] => storage.get<FamilyMember[]>(KEYS.FAMILY, []),
  add: (member: FamilyMember): boolean => storage.set(KEYS.FAMILY, [member, ...FamilyService.getAll()]),
  remove: (id: string): boolean => storage.set(KEYS.FAMILY, FamilyService.getAll().filter(m => m.id !== id))
};

// --- Persona Training Services ---
export const PersonaTrainingService = {
    getAllResponses: (): TrainingResponse[] => storage.get<TrainingResponse[]>(KEYS.TRAINING_DATA, []),
    saveResponse: (response: TrainingResponse): boolean => {
        const responses = PersonaTrainingService.getAllResponses();
        const filtered = responses.filter(r => r.promptId !== response.promptId);
        const success = storage.set(KEYS.TRAINING_DATA, [...filtered, response]);
        window.dispatchEvent(new CustomEvent('fidelity-update'));
        return success;
    }
};

// --- Legacy Services ---
export const LegacyService = {
  getSettings: (): LegacySettings => storage.get<LegacySettings>(KEYS.LEGACY_SETTINGS, { executorEmail: '', activationDate: '', isEnabled: false }),
  saveSettings: (settings: LegacySettings): boolean => storage.set(KEYS.LEGACY_SETTINGS, settings)
};

// --- Capsule Services ---
export const CapsuleService = {
  getAll: (): Capsule[] => storage.get<Capsule[]>(KEYS.CAPSULES, []),
  add: (capsule: Capsule): boolean => storage.set(KEYS.CAPSULES, [capsule, ...CapsuleService.getAll()]),
  delete: (id: string): boolean => storage.set(KEYS.CAPSULES, CapsuleService.getAll().filter(c => c.id !== id))
};

// --- Journal Services ---
export const JournalService = {
  getAll: (): JournalEntry[] => storage.get<JournalEntry[]>(KEYS.JOURNAL, []),
  
  // Updated to handle Media separation
  add: async (entry: JournalEntry): Promise<boolean> => {
    // If entry has heavy media, strip it from LocalStorage payload and save to IDB
    if (entry.media && entry.media.source && entry.media.source.length > 5000) {
        const mediaId = `media_${entry.id}`;
        await mediaStore.save(mediaId, entry.media.source);
        entry.media.source = `IDB::${mediaId}`; // Reference pointer
    }
    const success = storage.set(KEYS.JOURNAL, [entry, ...JournalService.getAll()]);
    window.dispatchEvent(new CustomEvent('fidelity-update'));
    return success;
  },
  
  delete: async (id: string): Promise<boolean> => {
    const entry = JournalService.getAll().find(e => e.id === id);
    if (entry?.media?.source?.startsWith('IDB::')) {
        const mediaId = entry.media.source.split('::')[1];
        await mediaStore.delete(mediaId);
    }
    return storage.set(KEYS.JOURNAL, JournalService.getAll().filter(e => e.id !== id));
  },

  // Helper to rehydrate media
  hydrateMedia: async (entry: JournalEntry): Promise<JournalEntry> => {
      if (entry.media && entry.media.source.startsWith('IDB::')) {
          const mediaId = entry.media.source.split('::')[1];
          const blobOrString = await mediaStore.get(mediaId);
          if (blobOrString) {
              return { 
                  ...entry, 
                  media: { 
                      ...entry.media, 
                      source: blobOrString as string 
                  } 
              };
          }
      }
      return entry;
  }
};

// --- Integration Services ---
export const IntegrationService = {
    getElevenLabsKey: (): string => storage.get<string>(KEYS.ELEVENLABS_KEY, ''),
    saveElevenLabsKey: (key: string): boolean => storage.set(KEYS.ELEVENLABS_KEY, key)
};

// --- Feed Services ---
export const FeedService = {
  getFeed: (): FeedItem[] => {
    const journalEntries = JournalService.getAll().map(entry => ({
        id: `journal-${entry.id}`,
        type: 'journal' as const,
        title: entry.title,
        subtitle: new Date(entry.date).toLocaleDateString(),
        date: entry.timestamp || new Date(entry.date).getTime(),
        content: entry.content
    }));
    const capsules = CapsuleService.getAll().map(capsule => ({
        id: `capsule-${capsule.id}`,
        type: 'capsule' as const,
        title: capsule.title,
        subtitle: `Unlock: ${new Date(capsule.unlockDate).toLocaleDateString()}`,
        date: capsule.created,
        content: capsule.message
    }));
    const social = storage.get<any[]>(KEYS.SOCIAL_HISTORY, []).map((s) => ({
        id: `social-${s.id}`,
        type: 'system' as const,
        title: `Posted to ${s.platform}`,
        subtitle: new Date(s.timestamp).toLocaleTimeString(),
        date: s.timestamp,
        content: s.content,
        icon: 'share'
    }));

    return [...journalEntries, ...capsules, ...social].sort((a, b) => b.date - a.date);
  },
  addSocialItem: (item: any) => {
      const history = storage.get<any[]>(KEYS.SOCIAL_HISTORY, []);
      storage.set(KEYS.SOCIAL_HISTORY, [item, ...history]);
  }
};

// --- Backup Services ---
export const BackupService = {
    exportData: async () => {
        const data: Record<string, any> = {};
        Object.entries(KEYS).forEach(([key, storageKey]) => {
             data[key] = storage.get(storageKey, null);
        });
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ilive_archive_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },
    generateLegacyPacket: async () => {
        const profile = ProfileService.getProfile();
        const family = FamilyService.getAll();
        const journal = JournalService.getAll();
        const settings = LegacyService.getSettings();
        
        const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Legacy Packet - ${profile.name}</title>
            <style>
                body { font-family: 'Georgia', serif; line-height: 1.6; color: #1a202c; max-width: 800px; margin: 40px auto; padding: 20px; }
                h1 { border-bottom: 2px solid #d4af37; padding-bottom: 10px; color: #1a202c; font-size: 32px; }
                h2 { color: #d4af37; margin-top: 40px; font-size: 24px; text-transform: uppercase; letter-spacing: 2px; }
                .section { margin-bottom: 40px; }
                .meta { color: #718096; font-size: 14px; margin-bottom: 20px; }
                .entry { background: #f7fafc; padding: 20px; border-left: 4px solid #d4af37; margin-bottom: 20px; border-radius: 4px; }
                .entry-date { font-weight: bold; color: #4a5568; font-size: 12px; text-transform: uppercase; margin-bottom: 8px; display: block; }
                .family-member { display: flex; align-items: center; gap: 15px; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
                .avatar { width: 40px; height: 40px; border-radius: 50%; background: #e2e8f0; }
                .manifesto { font-style: italic; font-size: 18px; line-height: 1.8; color: #2d3748; padding: 30px; background: #fffaf0; border: 1px solid #fae6b1; border-radius: 8px; }
                .footer { text-align: center; margin-top: 80px; color: #a0aec0; font-size: 12px; border-top: 1px solid #e2e8f0; padding-top: 20px; }
            </style>
        </head>
        <body>
            <h1>Legacy Packet: ${profile.name}</h1>
            <div class="meta">Generated via Ilive LifeLegacy AI on ${new Date().toLocaleDateString()}</div>
            
            ${profile.bio ? `
            <div class="section">
                <h2>Biography</h2>
                <p>${profile.bio}</p>
            </div>` : ''}

            ${profile.personality?.soulManifesto ? `
            <div class="section">
                <h2>Soul Manifesto</h2>
                <div class="manifesto">"${profile.personality.soulManifesto}"</div>
            </div>` : ''}

            <div class="section">
                <h2>Continuity Plan</h2>
                <p><strong>Executor:</strong> ${settings.executorEmail || 'Not Designated'}</p>
                <p><strong>Activation Protocol:</strong> ${settings.activationDate || 'Manual'}</p>
            </div>

            <div class="section">
                <h2>Inner Circle</h2>
                ${family.length > 0 ? family.map(f => `
                    <div class="family-member">
                        <div>
                            <strong>${f.name}</strong><br/>
                            <span style="color:#718096; font-size: 12px;">${f.relation}</span>
                        </div>
                    </div>
                `).join('') : '<p>No records found.</p>'}
            </div>

            <div class="section">
                <h2>Memory Archive</h2>
                ${journal.length > 0 ? journal.map(j => `
                    <div class="entry">
                        <span class="entry-date">${j.date}</span>
                        <h3>${j.title}</h3>
                        <p>${j.content}</p>
                    </div>
                `).join('') : '<p>The journal is empty.</p>'}
            </div>

            <div class="footer">
                Authenticated by Ilive Neural Hash • Local Storage Sovereign
            </div>
        </body>
        </html>
        `;

        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Legacy_Packet_${profile.name.replace(/\s+/g, '_')}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
};

export default {
  Auth: AuthService,
  AppState: AppStateService,
  Profile: ProfileService,
  Family: FamilyService,
  Legacy: LegacyService,
  Capsules: CapsuleService,
  Journal: JournalService,
  Integrations: IntegrationService,
  Feed: FeedService,
  Persona: PersonaTrainingService,
  AppIdentity: AppIdentityService,
  Fidelity: FidelityService,
  Backup: BackupService,
  MediaStore: mediaStore
};
