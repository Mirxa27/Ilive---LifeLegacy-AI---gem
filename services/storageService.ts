import { UserProfileData, Capsule, JournalEntry, FeedItem, FamilyMember, LegacySettings } from '../types';

// Storage Keys
const KEYS = {
  PROFILE: 'ilive_user_profile',
  CAPSULES: 'ilive_capsules',
  JOURNAL: 'ilive_journal_entries',
  ONBOARDED: 'ilive_has_onboarded',
  AUTH_TOKEN: 'ilive_auth_token',
  ELEVENLABS_KEY: 'ilive_elevenlabs_key',
  FAMILY: 'ilive_family_members',
  LEGACY_SETTINGS: 'ilive_legacy_settings'
};

// Utils: Input Sanitization
const sanitize = (input: any): any => {
    if (typeof input === 'string') {
        // Basic sanitization to prevent XSS (escapes HTML tags)
        return input.replace(/[<>]/g, '');
    }
    if (Array.isArray(input)) {
        return input.map(i => sanitize(i));
    }
    if (typeof input === 'object' && input !== null) {
        const result: any = {};
        for (const key in input) {
            result[key] = sanitize(input[key]);
        }
        return result;
    }
    return input;
};

// Generic Storage Helper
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
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
          console.error("Storage Limit Exceeded");
          // Ideally trigger a toast or notification here if possible context allowed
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
    // Save token and update profile if new
    storage.set(KEYS.AUTH_TOKEN, { email, timestamp: Date.now() });
    
    // Check if profile exists, if not create basic one
    const currentProfile = ProfileService.getProfile();
    if (currentProfile.name === 'Legacy User' && currentProfile.email === '') {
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

// --- Feed Service ---
export const FeedService = {
  getFeed: (): FeedItem[] => {
    const journal = JournalService.getAll().map(j => ({
        id: j.id,
        type: 'journal' as const,
        title: j.title,
        subtitle: j.date,
        date: parseInt(j.id) || Date.now(),
        content: j.content
    }));
    const capsules = CapsuleService.getAll().map(c => ({
        id: c.id,
        type: 'capsule' as const,
        title: c.title,
        subtitle: `Unlocks: ${c.unlockDate}`,
        date: c.created,
        content: c.message
    }));
    
    // Add a system welcome item if empty
    let items: FeedItem[] = [...journal, ...capsules];
    if (items.length === 0) {
        items.push({
            id: 'welcome',
            type: 'system',
            title: 'Welcome to I-Live',
            subtitle: 'Start your legacy journey',
            date: Date.now(),
            content: 'Tap the + button to create your first memory or interview.'
        });
    }

    // Sort by date desc
    return items.sort((a, b) => b.date - a.date);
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
  Feed: FeedService
};
