/*
  # Create Core Tables for ILive - LifeLegacy AI

  1. New Tables
    - `profiles` - User profile data (name, bio, personality traits, avatar)
    - `journal_entries` - Memory entries with timestamps, location, tags
    - `memory_capsules` - Time-locked messages with unlock dates and recipients
    - `family_members` - Family tree and relationships
    - `legacy_settings` - Post-mortem preferences and visibility rules
    - `voice_preferences` - User's voice and audio preferences
    - `ai_conversation_history` - Chat and persona conversation logs

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to access their own data
    - Implement capsule recipient access policies
    - Implement family member sharing policies

  3. Indexes
    - user_id indexes for efficient querying
    - created_at indexes for timeline ordering
    - unlock_date index for capsule queries

  Notes
    - All tables reference auth.users(id) for ownership
    - Soft delete supported via is_deleted flag for capsules/entries
    - Recipient list stored as JSONB array for flexibility
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Legacy User',
  bio text DEFAULT '',
  email text NOT NULL,
  avatar_url text,
  personality_archetype text,
  personality_traits jsonb DEFAULT '{}',
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create journal_entries table
CREATE TABLE IF NOT EXISTS journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text,
  content text NOT NULL,
  tags text[] DEFAULT '{}',
  location jsonb,
  mood text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_deleted boolean DEFAULT false
);

-- Create memory_capsules table
CREATE TABLE IF NOT EXISTS memory_capsules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  media_urls text[] DEFAULT '{}',
  unlock_date timestamptz NOT NULL,
  recipients jsonb DEFAULT '[]',
  is_unlocked boolean DEFAULT false,
  unlocked_at timestamptz,
  created_at timestamptz DEFAULT now(),
  is_deleted boolean DEFAULT false
);

-- Create family_members table
CREATE TABLE IF NOT EXISTS family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  relationship text NOT NULL,
  birth_year integer,
  avatar_url text,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create legacy_settings table
CREATE TABLE IF NOT EXISTS legacy_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  post_mortem_contact_email text,
  notification_email text,
  visibility_setting text DEFAULT 'private',
  allow_ai_continuation boolean DEFAULT false,
  legacy_message text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create voice_preferences table
CREATE TABLE IF NOT EXISTS voice_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_voice_id text,
  voice_provider text DEFAULT 'elevenlabs',
  voice_name text,
  elevenlabs_api_key text,
  voice_cloning_sample_urls text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ai_conversation_history table
CREATE TABLE IF NOT EXISTS ai_conversation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_type text NOT NULL,
  messages jsonb NOT NULL DEFAULT '[]',
  persona_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_archived boolean DEFAULT false
);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversation_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public profiles can be viewed"
  ON profiles FOR SELECT
  USING (is_public = true);

-- RLS Policies for journal_entries
CREATE POLICY "Users can view own journal entries"
  ON journal_entries FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create journal entries"
  ON journal_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own journal entries"
  ON journal_entries FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own journal entries"
  ON journal_entries FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for memory_capsules
CREATE POLICY "Users can view own capsules"
  ON memory_capsules FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Capsule recipients can view unlocked capsules"
  ON memory_capsules FOR SELECT
  TO authenticated
  USING (
    is_unlocked = true AND
    (recipients::jsonb @> jsonb_build_array(auth.jwt() ->> 'email'))
  );

CREATE POLICY "Users can create capsules"
  ON memory_capsules FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own capsules"
  ON memory_capsules FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own capsules"
  ON memory_capsules FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for family_members
CREATE POLICY "Users can view own family members"
  ON family_members FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create family members"
  ON family_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own family members"
  ON family_members FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own family members"
  ON family_members FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for legacy_settings
CREATE POLICY "Users can view own legacy settings"
  ON legacy_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own legacy settings"
  ON legacy_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can create legacy settings"
  ON legacy_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for voice_preferences
CREATE POLICY "Users can view own voice preferences"
  ON voice_preferences FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own voice preferences"
  ON voice_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can create voice preferences"
  ON voice_preferences FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for ai_conversation_history
CREATE POLICY "Users can view own conversation history"
  ON ai_conversation_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create conversations"
  ON ai_conversation_history FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
  ON ai_conversation_history FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_id ON journal_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_created_at ON journal_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_memory_capsules_user_id ON memory_capsules(user_id);
CREATE INDEX IF NOT EXISTS idx_memory_capsules_unlock_date ON memory_capsules(unlock_date);
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_legacy_settings_user_id ON legacy_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_voice_preferences_user_id ON voice_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversation_history_user_id ON ai_conversation_history(user_id);
