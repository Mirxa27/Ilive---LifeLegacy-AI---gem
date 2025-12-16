import { createClient, SupabaseClient, User, AuthChangeEvent, Session } from '@supabase/supabase-js';
import { UserProfileData, Capsule, JournalEntry, FamilyMember, LegacySettings, TrainingResponse } from '../types';
import { 
  UserProfileDataSchema, 
  JournalEntrySchema, 
  CapsuleSchema, 
  FamilyMemberSchema, 
  LegacySettingsSchema,
  TrainingResponseSchema,
  safeParseWithDefault 
} from '../lib/schemas';
import toast from '../lib/toast';

// PostgreSQL error codes
const PGRST_NO_ROWS = 'PGRST116';

// Type definitions for Supabase responses
interface SupabaseError {
  message: string;
  code?: string;
}

interface AuthResult {
  user: User | null;
  error: string | null;
}

// Get Supabase configuration from environment variables
const getSupabaseConfig = () => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    return { supabaseUrl, supabaseAnonKey };
};

// Initialize Supabase client if credentials are available
let supabaseClient: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
    if (supabaseClient) return supabaseClient;
    
    const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig();
    
    if (!supabaseUrl || !supabaseAnonKey) {
        console.log('Supabase not configured - using local storage');
        return null;
    }
    
    try {
        supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
            },
        });
        return supabaseClient;
    } catch (error) {
        console.error('Failed to initialize Supabase client:', error);
        return null;
    }
};

// Check if Supabase is available
export const isSupabaseEnabled = (): boolean => {
    const { supabaseUrl, supabaseAnonKey } = getSupabaseConfig();
    return !!(supabaseUrl && supabaseAnonKey);
};

// --- User Profile Operations ---
export const SupabaseProfileService = {
    getProfile: async (userId: string): Promise<UserProfileData | null> => {
        const client = getSupabaseClient();
        if (!client) return null;
        
        try {
            const { data, error } = await client
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();
            
            if (error) throw error;
            return data as UserProfileData;
        } catch (error) {
            console.error('Error fetching profile:', error);
            return null;
        }
    },
    
    saveProfile: async (userId: string, profile: UserProfileData): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('profiles')
                .upsert({ id: userId, ...profile, updated_at: new Date().toISOString() });
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error saving profile:', error);
            return false;
        }
    }
};

// --- Journal Operations ---
export const SupabaseJournalService = {
    getAll: async (userId: string): Promise<JournalEntry[]> => {
        const client = getSupabaseClient();
        if (!client) return [];
        
        try {
            const { data, error } = await client
                .from('journal_entries')
                .select('*')
                .eq('user_id', userId)
                .order('timestamp', { ascending: false });
            
            if (error) throw error;
            return data as JournalEntry[];
        } catch (error) {
            console.error('Error fetching journal entries:', error);
            return [];
        }
    },
    
    add: async (userId: string, entry: JournalEntry): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('journal_entries')
                .insert({ user_id: userId, ...entry });
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error adding journal entry:', error);
            return false;
        }
    },
    
    delete: async (entryId: string): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('journal_entries')
                .delete()
                .eq('id', entryId);
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error deleting journal entry:', error);
            return false;
        }
    }
};

// --- Capsule Operations ---
export const SupabaseCapsuleService = {
    getAll: async (userId: string): Promise<Capsule[]> => {
        const client = getSupabaseClient();
        if (!client) return [];
        
        try {
            const { data, error } = await client
                .from('capsules')
                .select('*')
                .eq('user_id', userId)
                .order('created', { ascending: false });
            
            if (error) throw error;
            return data as Capsule[];
        } catch (error) {
            console.error('Error fetching capsules:', error);
            return [];
        }
    },
    
    add: async (userId: string, capsule: Capsule): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('capsules')
                .insert({ user_id: userId, ...capsule });
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error adding capsule:', error);
            return false;
        }
    },
    
    delete: async (capsuleId: string): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('capsules')
                .delete()
                .eq('id', capsuleId);
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error deleting capsule:', error);
            return false;
        }
    }
};

// --- Family Operations ---
export const SupabaseFamilyService = {
    getAll: async (userId: string): Promise<FamilyMember[]> => {
        const client = getSupabaseClient();
        if (!client) return [];
        
        try {
            const { data, error } = await client
                .from('family_members')
                .select('*')
                .eq('user_id', userId);
            
            if (error) throw error;
            return data as FamilyMember[];
        } catch (error) {
            console.error('Error fetching family members:', error);
            return [];
        }
    },
    
    add: async (userId: string, member: FamilyMember): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('family_members')
                .insert({ user_id: userId, ...member });
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error adding family member:', error);
            return false;
        }
    },
    
    remove: async (memberId: string): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('family_members')
                .delete()
                .eq('id', memberId);
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error removing family member:', error);
            return false;
        }
    }
};

// --- Training Data Operations ---
export const SupabaseTrainingService = {
    getAllResponses: async (userId: string): Promise<TrainingResponse[]> => {
        const client = getSupabaseClient();
        if (!client) return [];
        
        try {
            const { data, error } = await client
                .from('training_responses')
                .select('*')
                .eq('user_id', userId)
                .order('timestamp', { ascending: false });
            
            if (error) throw error;
            return data as TrainingResponse[];
        } catch (error) {
            console.error('Error fetching training responses:', error);
            return [];
        }
    },
    
    saveResponse: async (userId: string, response: TrainingResponse): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('training_responses')
                .upsert({ 
                    user_id: userId, 
                    prompt_id: response.promptId,
                    phase_id: response.phaseId,
                    question: response.question,
                    answer: response.answer,
                    timestamp: response.timestamp
                });
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error saving training response:', error);
            return false;
        }
    }
};

// --- Legacy Settings Operations ---
export const SupabaseLegacyService = {
    getSettings: async (userId: string): Promise<LegacySettings | null> => {
        const client = getSupabaseClient();
        if (!client) return null;
        
        try {
            const { data, error } = await client
                .from('legacy_settings')
                .select('*')
                .eq('user_id', userId)
                .single();
            
            if (error && error.code !== PGRST_NO_ROWS) throw error; // PGRST_NO_ROWS is "no rows"
            return data as LegacySettings;
        } catch (error) {
            console.error('Error fetching legacy settings:', error);
            return null;
        }
    },
    
    saveSettings: async (userId: string, settings: LegacySettings): Promise<boolean> => {
        const client = getSupabaseClient();
        if (!client) return false;
        
        try {
            const { error } = await client
                .from('legacy_settings')
                .upsert({ user_id: userId, ...settings, updated_at: new Date().toISOString() });
            
            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error saving legacy settings:', error);
            return false;
        }
    }
};

// --- Authentication Service ---
export const SupabaseAuthService = {
    signUp: async (email: string, password: string, name: string): Promise<AuthResult> => {
        const client = getSupabaseClient();
        if (!client) return { user: null, error: 'Supabase not configured' };
        
        try {
            const { data, error } = await client.auth.signUp({
                email,
                password,
                options: {
                    data: { name }
                }
            });
            
            if (error) throw error;
            toast.success('Account created successfully');
            return { user: data.user, error: null };
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Sign up failed';
            console.error('Sign up error:', error);
            toast.error(errorMessage);
            return { user: null, error: errorMessage };
        }
    },
    
    signIn: async (email: string, password: string): Promise<AuthResult> => {
        const client = getSupabaseClient();
        if (!client) return { user: null, error: 'Supabase not configured' };
        
        try {
            const { data, error } = await client.auth.signInWithPassword({
                email,
                password
            });
            
            if (error) throw error;
            toast.success('Signed in successfully');
            return { user: data.user, error: null };
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Sign in failed';
            console.error('Sign in error:', error);
            toast.error(errorMessage);
            return { user: null, error: errorMessage };
        }
    },
    
    signOut: async (): Promise<void> => {
        const client = getSupabaseClient();
        if (!client) return;
        
        try {
            await client.auth.signOut();
            toast.success('Signed out');
        } catch (error) {
            console.error('Sign out error:', error);
            toast.error('Failed to sign out');
        }
    },
    
    getCurrentUser: async (): Promise<User | null> => {
        const client = getSupabaseClient();
        if (!client) return null;
        
        try {
            const { data: { user } } = await client.auth.getUser();
            return user;
        } catch (error) {
            console.error('Error getting current user:', error);
            return null;
        }
    },
    
    onAuthStateChange: (callback: (user: User | null) => void) => {
        const client = getSupabaseClient();
        if (!client) return { data: { subscription: { unsubscribe: () => {} } } };
        
        return client.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
            callback(session?.user || null);
        });
    }
};

export default {
    isEnabled: isSupabaseEnabled,
    getClient: getSupabaseClient,
    Auth: SupabaseAuthService,
    Profile: SupabaseProfileService,
    Journal: SupabaseJournalService,
    Capsules: SupabaseCapsuleService,
    Family: SupabaseFamilyService,
    Training: SupabaseTrainingService,
    Legacy: SupabaseLegacyService
};
