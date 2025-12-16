
import { UserProfileData, Capsule, JournalEntry, FeedItem, FamilyMember, LegacySettings, TrainingResponse } from '../types';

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
  TRAINING_DATA: 'ilive_persona_training'
};

// --- UTILS ---

// Type-safe value type
type SanitizableValue = string | number | boolean | null | undefined | SanitizableValue[] | { [key: string]: SanitizableValue };

// Input Sanitization
const sanitize = <T extends SanitizableValue>(input: T): T => {
    if (typeof input === 'string') {
        // Basic sanitization to prevent XSS (escapes HTML tags)
        return input.replace(/[<>]/g, '') as T;
    }
    if (Array.isArray(input)) {
        return input.map(i => sanitize(i)) as T;
    }
    if (typeof input === 'object' && input !== null) {
        const result: Record<string, SanitizableValue> = {};
        for (const key in input) {
            result[key] = sanitize((input as Record<string, SanitizableValue>)[key]);
        }
        return result as T;
    }
    return input;
};

// Image Compression (Prevents QuotaExceededError)
export const compressImage = (base64Str: string, maxWidth = 800, quality = 0.7): Promise<string> => {
  return new Promise((resolve) => {
    if (!base64Str || !base64Str.startsWith('data:image')) {
        resolve(base64Str);
        return;
    }
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
      } else {
          resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str); // Fail safe
  });
};

// Generic Storage Helper with Error Handling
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
      const sanitizedValue = sanitize(value);
      localStorage.setItem(key, JSON.stringify(sanitizedValue));
      return true;
    } catch (e) {
      console.error(`Error saving ${key} to storage`, e);
      if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
           // Dispatch event for UI handling
           window.dispatchEvent(new CustomEvent('storage-quota-exceeded'));
           if (typeof (window as any).Toastify !== 'undefined') {
                (window as any).Toastify({ 
                    text: "Storage Full! Please delete some items or export a backup.", 
                    style: { background: "#ef4444" },
                    duration: 5000 
                }).showToast();
           }
      }
      return false;
    }
  },
  remove: (key: string) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error(`Error removing ${key}`, e);
    }
  }
};

// --- Auth Services ---
export const AuthService = {
  isAuthenticated: (): boolean => {
    return !!localStorage.getItem(KEYS.AUTH_TOKEN);
  },
  login: (name: string, email: string): boolean => {
    storage.set(KEYS.AUTH_TOKEN, { email, timestamp: Date.now() });
    
    const currentProfile = ProfileService.getProfile();
    if (currentProfile.name === 'Legacy User' && !currentProfile.email) {
       ProfileService.saveProfile({
           ...currentProfile,
           name,
           email
       });
    }
    return true;
  },
  logout: () => {
    storage.remove(KEYS.AUTH_TOKEN);
  }
};

// --- App State Services ---
export const AppStateService = {
  isOnboarded: (): boolean => {
    return storage.get<boolean>(KEYS.ONBOARDED, false);
  },
  completeOnboarding: (): boolean => {
    return storage.set(KEYS.ONBOARDED, true);
  }
};

// --- Profile Services ---
export const ProfileService = {
  getProfile: (): UserProfileData => {
    return storage.get<UserProfileData>(KEYS.PROFILE, {
      name: 'Legacy User',
      bio: 'Preserving my story for the future.',
      email: ''
    });
  },
  saveProfile: (profile: UserProfileData): boolean => {
    // Compress avatar if present and large
    if (profile.avatar && profile.avatar.length > 500000) { // 500KB check
         compressImage(profile.avatar).then(compressed => {
             const optimizedProfile = { ...profile, avatar: compressed };
             storage.set(KEYS.PROFILE, optimizedProfile);
         });
         return true; // Optimistic return
    }
    return storage.set(KEYS.PROFILE, profile);
  }
};

// --- Family Services ---
export const FamilyService = {
  getAll: (): FamilyMember[] => {
    return storage.get<FamilyMember[]>(KEYS.FAMILY, []);
  },
  add: (member: FamilyMember): boolean => {
    const list = FamilyService.getAll();
    return storage.set(KEYS.FAMILY, [member, ...list]);
  },
  remove: (id: string): boolean => {
    const list = FamilyService.getAll();
    return storage.set(KEYS.FAMILY, list.filter(m => m.id !== id));
  }
};

// --- Persona Training Services ---
export const PersonaTrainingService = {
    getAllResponses: (): TrainingResponse[] => {
        return storage.get<TrainingResponse[]>(KEYS.TRAINING_DATA, []);
    },
    saveResponse: (response: TrainingResponse): boolean => {
        const responses = PersonaTrainingService.getAllResponses();
        // Remove existing response for this prompt if exists (overwrite)
        const filtered = responses.filter(r => r.promptId !== response.promptId);
        return storage.set(KEYS.TRAINING_DATA, [...filtered, response]);
    },
    getProgress: () => {
        const responses = PersonaTrainingService.getAllResponses();
        return responses.length;
    }
};

// --- Legacy Services ---
export const LegacyService = {
  getSettings: (): LegacySettings => {
    return storage.get<LegacySettings>(KEYS.LEGACY_SETTINGS, {
      executorEmail: '',
      activationDate: '',
      isEnabled: false
    });
  },
  saveSettings: (settings: LegacySettings): boolean => {
    return storage.set(KEYS.LEGACY_SETTINGS, settings);
  }
};

// --- Capsule Services ---
export const CapsuleService = {
  getAll: (): Capsule[] => {
    return storage.get<Capsule[]>(KEYS.CAPSULES, []);
  },
  add: (capsule: Capsule): boolean => {
    const capsules = CapsuleService.getAll();
    return storage.set(KEYS.CAPSULES, [capsule, ...capsules]);
  },
  delete: (id: string): boolean => {
    const capsules = CapsuleService.getAll();
    const updated = capsules.filter(c => c.id !== id);
    return storage.set(KEYS.CAPSULES, updated);
  }
};

// --- Journal Services ---
export const JournalService = {
  getAll: (): JournalEntry[] => {
    return storage.get<JournalEntry[]>(KEYS.JOURNAL, []);
  },
  add: (entry: JournalEntry): boolean => {
    // Handle Compression for Media Images
    if (entry.media && entry.media.type === 'image' && entry.media.source.length > 500000) {
        compressImage(entry.media.source).then(compressed => {
            const optimizedEntry = { 
                ...entry, 
                media: { ...entry.media!, source: compressed } 
            };
            const entries = JournalService.getAll();
            storage.set(KEYS.JOURNAL, [optimizedEntry, ...entries]);
        });
        return true; // Optimistic return
    }

    const entries = JournalService.getAll();
    return storage.set(KEYS.JOURNAL, [entry, ...entries]);
  },
  delete: (id: string): boolean => {
    const entries = JournalService.getAll();
    const updated = entries.filter(e => e.id !== id);
    return storage.set(KEYS.JOURNAL, updated);
  }
};

// --- Integration Services ---
export const IntegrationService = {
    getElevenLabsKey: (): string => {
        return storage.get<string>(KEYS.ELEVENLABS_KEY, '');
    },
    saveElevenLabsKey: (key: string): boolean => {
        return storage.set(KEYS.ELEVENLABS_KEY, key);
    }
};

// --- Feed Services ---
export const FeedService = {
  getFeed: (): FeedItem[] => {
    try {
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

        // Combine and sort by date descending
        const feed: FeedItem[] = [...journalEntries, ...capsules].sort((a, b) => b.date - a.date);
        return feed;
    } catch (e) {
        console.error("Error generating feed", e);
        return [];
    }
  }
};

// --- Backup & Export Service ---
export const BackupService = {
    exportData: () => {
        const data = {
            profile: ProfileService.getProfile(),
            journal: JournalService.getAll(),
            capsules: CapsuleService.getAll(),
            family: FamilyService.getAll(),
            training: PersonaTrainingService.getAllResponses(),
            settings: LegacyService.getSettings(),
            version: '1.0',
            timestamp: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ilive-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },
    
    importData: async (file: File): Promise<boolean> => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target?.result as string);
                    if (data.profile) storage.set(KEYS.PROFILE, data.profile);
                    if (data.journal) storage.set(KEYS.JOURNAL, data.journal);
                    if (data.capsules) storage.set(KEYS.CAPSULES, data.capsules);
                    if (data.family) storage.set(KEYS.FAMILY, data.family);
                    if (data.training) storage.set(KEYS.TRAINING_DATA, data.training);
                    if (data.settings) storage.set(KEYS.LEGACY_SETTINGS, data.settings);
                    
                    // Mark as onboarded if imported data exists
                    if (data.profile) storage.set(KEYS.ONBOARDED, true);
                    
                    resolve(true);
                } catch (err) {
                    console.error("Import failed", err);
                    resolve(false);
                }
            };
            reader.readAsText(file);
        });
    },

    generateLegacyPacket: () => {
        const profile = ProfileService.getProfile();
        const journal = JournalService.getAll();
        const family = FamilyService.getAll();
        const capsules = CapsuleService.getAll();
        const training = PersonaTrainingService.getAllResponses();

        const html = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Legacy of ${profile.name}</title>
                <style>
                    body { font-family: 'Georgia', serif; line-height: 1.8; color: #333; max-width: 800px; margin: 0 auto; padding: 40px; background: #fdfbf7; }
                    h1, h2, h3 { color: #1e293b; border-bottom: 2px solid #d4af37; padding-bottom: 10px; margin-top: 40px; font-family: 'Playfair Display', serif; }
                    h1 { font-size: 3em; text-align: center; border: none; margin-bottom: 10px; }
                    .subtitle { text-align: center; color: #64748b; font-style: italic; margin-bottom: 50px; }
                    .section { margin-bottom: 50px; background: white; padding: 30px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border-radius: 8px; }
                    .entry { margin-bottom: 30px; border-left: 4px solid #d4af37; padding-left: 20px; }
                    .meta { color: #94a3b8; font-size: 0.85em; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
                    .family-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; }
                    .family-member { background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; }
                    img.avatar { width: 150px; height: 150px; border-radius: 50%; display: block; margin: 0 auto 20px; object-fit: cover; border: 4px solid #d4af37; }
                </style>
            </head>
            <body>
                ${profile.avatar ? `<img src="${profile.avatar}" class="avatar" alt="${profile.name}" />` : ''}
                <h1>${profile.name}</h1>
                <p class="subtitle">"The stories we leave behind are the bridges to the future."</p>
                
                <div class="section">
                    <h2>About Me</h2>
                    <p><strong>Bio:</strong> ${profile.bio}</p>
                    ${profile.email ? `<p><strong>Contact:</strong> ${profile.email}</p>` : ''}
                    ${profile.personality ? `<p><strong>Archetype:</strong> ${profile.personality.archetype}</p>` : ''}
                </div>

                <div class="section">
                    <h2>Persona Training</h2>
                    ${training.length > 0 ? training.map(t => `
                        <div class="entry" style="border-left-color: #0ea5e9;">
                            <h3>${t.question}</h3>
                            <p>${t.answer}</p>
                        </div>
                    `).join('') : '<p>No training data recorded.</p>'}
                </div>

                <div class="section">
                    <h2>Family Circle</h2>
                    <div class="family-grid">
                        ${family.map(m => `
                            <div class="family-member">
                                <strong>${m.name}</strong><br/>
                                <span style="color:#64748b; font-size:0.9em">${m.relation}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="section">
                    <h2>Journal Entries</h2>
                    ${journal.length > 0 ? journal.map(j => `
                        <div class="entry">
                            <h3>${j.title}</h3>
                            <div class="meta">${j.date}</div>
                            <p>${j.content}</p>
                            ${j.media && j.media.type === 'image' ? `<img src="${j.media.source}" style="max-width:100%; border-radius:8px; margin-top:10px;" />` : ''}
                        </div>
                    `).join('') : '<p>No journal entries recorded.</p>'}
                </div>
                
                <div class="section">
                    <h2>Time Capsules</h2>
                    ${capsules.length > 0 ? capsules.map(c => `
                        <div class="entry" style="border-left-color: #ec4899;">
                            <h3>${c.title}</h3>
                            <div class="meta">Unlock Date: ${c.unlockDate} | To: ${c.recipients || 'Anyone'}</div>
                            <p>${c.message}</p>
                        </div>
                    `).join('') : '<p>No time capsules sealed.</p>'}
                </div>
                
                <div style="text-align: center; margin-top: 60px; color: #cbd5e1; font-size: 0.8em;">
                    Generated by Ilive Legacy AI • ${new Date().toLocaleDateString()}
                </div>
            </body>
            </html>
        `;
        
        const blob = new Blob([html], { type: 'text/html' });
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
  Backup: BackupService
};
