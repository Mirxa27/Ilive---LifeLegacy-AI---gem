import { supabase } from './supabaseClient';

// Types
export interface Profile {
  id?: string;
  user_id?: string;
  name: string;
  bio: string;
  email: string;
  avatar_url?: string;
  personality_archetype?: string;
  personality_traits?: any;
  is_public?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface JournalEntry {
  id?: string;
  user_id?: string;
  title?: string;
  content: string;
  tags?: string[];
  location?: any;
  mood?: string;
  created_at?: string;
  updated_at?: string;
  is_deleted?: boolean;
}

export interface MemoryCapsule {
  id?: string;
  user_id?: string;
  title: string;
  content: string;
  media_urls?: string[];
  unlock_date: string;
  recipients?: string[];
  is_unlocked?: boolean;
  unlocked_at?: string;
  created_at?: string;
  is_deleted?: boolean;
}

export interface FamilyMember {
  id?: string;
  user_id?: string;
  name: string;
  relationship: string;
  birth_year?: number;
  avatar_url?: string;
  bio?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LegacySettings {
  id?: string;
  user_id?: string;
  post_mortem_contact_email?: string;
  notification_email?: string;
  visibility_setting?: string;
  allow_ai_continuation?: boolean;
  legacy_message?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VoicePreferences {
  id?: string;
  user_id?: string;
  preferred_voice_id?: string;
  voice_provider?: string;
  voice_name?: string;
  elevenlabs_api_key?: string;
  voice_cloning_sample_urls?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface ConversationHistory {
  id?: string;
  user_id?: string;
  conversation_type: string;
  messages: any[];
  persona_name?: string;
  created_at?: string;
  updated_at?: string;
  is_archived?: boolean;
}

class DatabaseService {
  // ==================== PROFILES ====================

  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async upsertProfile(userId: string, profile: Profile): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        user_id: userId,
        ...profile,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ==================== JOURNAL ENTRIES ====================

  async getJournalEntries(userId: string, limit = 50): Promise<JournalEntry[]> {
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  }

  async getJournalEntry(entryId: string): Promise<JournalEntry | null> {
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('id', entryId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async createJournalEntry(userId: string, entry: JournalEntry): Promise<JournalEntry> {
    const { data, error } = await supabase
      .from('journal_entries')
      .insert({
        user_id: userId,
        ...entry,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateJournalEntry(entryId: string, entry: Partial<JournalEntry>): Promise<JournalEntry> {
    const { data, error } = await supabase
      .from('journal_entries')
      .update({
        ...entry,
        updated_at: new Date().toISOString(),
      })
      .eq('id', entryId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteJournalEntry(entryId: string): Promise<void> {
    const { error } = await supabase
      .from('journal_entries')
      .update({ is_deleted: true })
      .eq('id', entryId);

    if (error) throw error;
  }

  // ==================== MEMORY CAPSULES ====================

  async getMemoryCapsules(userId: string): Promise<MemoryCapsule[]> {
    const { data, error } = await supabase
      .from('memory_capsules')
      .select('*')
      .eq('user_id', userId)
      .eq('is_deleted', false)
      .order('unlock_date', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async getMemoryCapsule(capsuleId: string): Promise<MemoryCapsule | null> {
    const { data, error } = await supabase
      .from('memory_capsules')
      .select('*')
      .eq('id', capsuleId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async createMemoryCapsule(userId: string, capsule: MemoryCapsule): Promise<MemoryCapsule> {
    const { data, error } = await supabase
      .from('memory_capsules')
      .insert({
        user_id: userId,
        ...capsule,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateMemoryCapsule(capsuleId: string, capsule: Partial<MemoryCapsule>): Promise<MemoryCapsule> {
    const { data, error } = await supabase
      .from('memory_capsules')
      .update(capsule)
      .eq('id', capsuleId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteMemoryCapsule(capsuleId: string): Promise<void> {
    const { error } = await supabase
      .from('memory_capsules')
      .update({ is_deleted: true })
      .eq('id', capsuleId);

    if (error) throw error;
  }

  // ==================== FAMILY MEMBERS ====================

  async getFamilyMembers(userId: string): Promise<FamilyMember[]> {
    const { data, error } = await supabase
      .from('family_members')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async addFamilyMember(userId: string, member: FamilyMember): Promise<FamilyMember> {
    const { data, error } = await supabase
      .from('family_members')
      .insert({
        user_id: userId,
        ...member,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateFamilyMember(memberId: string, member: Partial<FamilyMember>): Promise<FamilyMember> {
    const { data, error } = await supabase
      .from('family_members')
      .update({
        ...member,
        updated_at: new Date().toISOString(),
      })
      .eq('id', memberId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteFamilyMember(memberId: string): Promise<void> {
    const { error } = await supabase
      .from('family_members')
      .delete()
      .eq('id', memberId);

    if (error) throw error;
  }

  // ==================== LEGACY SETTINGS ====================

  async getLegacySettings(userId: string): Promise<LegacySettings | null> {
    const { data, error } = await supabase
      .from('legacy_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async upsertLegacySettings(userId: string, settings: LegacySettings): Promise<LegacySettings> {
    const { data, error } = await supabase
      .from('legacy_settings')
      .upsert({
        user_id: userId,
        ...settings,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ==================== VOICE PREFERENCES ====================

  async getVoicePreferences(userId: string): Promise<VoicePreferences | null> {
    const { data, error } = await supabase
      .from('voice_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async upsertVoicePreferences(userId: string, preferences: VoicePreferences): Promise<VoicePreferences> {
    const { data, error } = await supabase
      .from('voice_preferences')
      .upsert({
        user_id: userId,
        ...preferences,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ==================== CONVERSATION HISTORY ====================

  async getConversationHistory(userId: string, type: string): Promise<ConversationHistory | null> {
    const { data, error } = await supabase
      .from('ai_conversation_history')
      .select('*')
      .eq('user_id', userId)
      .eq('conversation_type', type)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async saveConversation(userId: string, conversation: ConversationHistory): Promise<ConversationHistory> {
    const { data, error } = await supabase
      .from('ai_conversation_history')
      .insert({
        user_id: userId,
        ...conversation,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateConversation(conversationId: string, conversation: Partial<ConversationHistory>): Promise<ConversationHistory> {
    const { data, error } = await supabase
      .from('ai_conversation_history')
      .update({
        ...conversation,
        updated_at: new Date().toISOString(),
      })
      .eq('id', conversationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Check if user profile exists
   */
  async profileExists(userId: string): Promise<boolean> {
    const profile = await this.getProfile(userId);
    return profile !== null;
  }

  /**
   * Initialize user profile on first login
   */
  async initializeUserProfile(userId: string, email: string): Promise<Profile> {
    return this.upsertProfile(userId, {
      user_id: userId,
      name: 'Legacy User',
      bio: 'Preserving my story for the future.',
      email,
      is_public: false,
    });
  }
}

export default new DatabaseService();
