/**
 * Zod validation schemas for all data types
 * Provides runtime validation for external data
 */
import { z } from 'zod';
import { ViewState } from '../types';

// --- Base Schemas ---

export const ViewStateSchema = z.nativeEnum(ViewState);

// --- Chat & Messages ---

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string(),
  timestamp: z.number(),
  groundingUrls: z.array(z.object({
    uri: z.string().url(),
    title: z.string()
  })).optional()
});

// --- Journal ---

export const JournalMediaSchema = z.object({
  type: z.enum(['image', 'video', 'audio']),
  source: z.string(),
  mimeType: z.string().optional()
});

export const JournalLocationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  name: z.string()
});

export const JournalEntrySchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  content: z.string(),
  date: z.string(),
  location: JournalLocationSchema.optional(),
  groundingLinks: z.array(z.object({
    uri: z.string(),
    title: z.string()
  })).optional(),
  timestamp: z.number().optional(),
  media: JournalMediaSchema.optional()
});

// --- Avatar & Personality ---

export const AvatarConfigSchema = z.object({
  style: z.enum(['minimalist', 'cartoon', 'abstract', 'silhouette']),
  color: z.string()
});

export const PersonalityProfileSchema = z.object({
  archetype: z.string(),
  traits: z.array(z.string()),
  description: z.string(),
  suggestedFeature: ViewStateSchema
});

// --- Voice ---

export const VoicePreferenceSchema = z.object({
  provider: z.enum(['gemini', 'elevenlabs']),
  voiceId: z.string(),
  name: z.string()
});

// --- Security ---

export const SecurityConfigSchema = z.object({
  pin: z.string().optional(),
  enabled: z.boolean()
});

// --- Training ---

export const TrainingResponseSchema = z.object({
  phaseId: z.string(),
  promptId: z.string(),
  question: z.string(),
  answer: z.string(),
  timestamp: z.number()
});

// --- Social ---

export const SocialPermissionsSchema = z.object({
  autoPost: z.boolean(),
  autoReply: z.boolean(),
  mimicStyle: z.boolean()
});

export const SocialConnectionSchema = z.object({
  platform: z.enum(['twitter', 'instagram', 'linkedin']),
  username: z.string().optional(),
  connected: z.boolean(),
  permissions: SocialPermissionsSchema,
  lastSync: z.number().optional()
});

// --- User Profile ---

export const UserProfileDataSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  bio: z.string(),
  avatar: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  avatarConfig: AvatarConfigSchema.optional(),
  personality: PersonalityProfileSchema.optional(),
  voicePreference: VoicePreferenceSchema.optional(),
  security: SecurityConfigSchema.optional(),
  trainingResponses: z.array(TrainingResponseSchema).optional(),
  socialConnections: z.array(SocialConnectionSchema).optional()
});

// --- Capsule ---

export const CapsuleSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  message: z.string().min(1, 'Message is required'),
  unlockDate: z.string(),
  recipients: z.string(),
  created: z.number()
});

// --- Family ---

export const FamilyMemberSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  relation: z.string().min(1, 'Relation is required'),
  avatar: z.string().optional()
});

// --- Legacy Settings ---

export const LegacySettingsSchema = z.object({
  executorEmail: z.string().email().or(z.literal('')),
  activationDate: z.string(),
  isEnabled: z.boolean()
});

// --- Feed Item ---

export const FeedItemSchema = z.object({
  id: z.string(),
  type: z.enum(['journal', 'capsule', 'system']),
  title: z.string(),
  subtitle: z.string(),
  date: z.number(),
  content: z.string().optional(),
  icon: z.unknown().optional()
});

// --- Video Generation ---

export const VeoGenerationSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  videoUri: z.string().optional(),
  status: z.enum(['generating', 'completed', 'failed']),
  timestamp: z.number()
});

// --- ElevenLabs Voice ---

export const ElevenLabsVoiceSchema = z.object({
  voice_id: z.string(),
  name: z.string(),
  category: z.string(),
  preview_url: z.string()
});

// --- API Response Schemas ---

export const PersonalityAnalysisResponseSchema = z.object({
  archetype: z.string(),
  traits: z.array(z.string()),
  description: z.string(),
  suggestedFeature: z.string()
});

export const GroundingUrlSchema = z.object({
  uri: z.string(),
  title: z.string()
});

export const SearchResultSchema = z.object({
  text: z.string(),
  urls: z.array(GroundingUrlSchema)
});

// --- Supabase Auth Response ---

export const SupabaseUserSchema = z.object({
  id: z.string(),
  email: z.string().email().optional(),
  user_metadata: z.record(z.unknown()).optional(),
  created_at: z.string().optional()
});

export const AuthResponseSchema = z.object({
  user: SupabaseUserSchema.nullable(),
  error: z.string().nullable()
});

// --- Backup Data ---

export const BackupDataSchema = z.object({
  profile: UserProfileDataSchema,
  journal: z.array(JournalEntrySchema),
  capsules: z.array(CapsuleSchema),
  family: z.array(FamilyMemberSchema),
  training: z.array(TrainingResponseSchema),
  settings: LegacySettingsSchema,
  version: z.string(),
  timestamp: z.string()
});

// --- Type exports from schemas ---

export type ValidatedChatMessage = z.infer<typeof ChatMessageSchema>;
export type ValidatedJournalMedia = z.infer<typeof JournalMediaSchema>;
export type ValidatedJournalEntry = z.infer<typeof JournalEntrySchema>;
export type ValidatedAvatarConfig = z.infer<typeof AvatarConfigSchema>;
export type ValidatedPersonalityProfile = z.infer<typeof PersonalityProfileSchema>;
export type ValidatedVoicePreference = z.infer<typeof VoicePreferenceSchema>;
export type ValidatedSecurityConfig = z.infer<typeof SecurityConfigSchema>;
export type ValidatedTrainingResponse = z.infer<typeof TrainingResponseSchema>;
export type ValidatedSocialPermissions = z.infer<typeof SocialPermissionsSchema>;
export type ValidatedSocialConnection = z.infer<typeof SocialConnectionSchema>;
export type ValidatedUserProfileData = z.infer<typeof UserProfileDataSchema>;
export type ValidatedCapsule = z.infer<typeof CapsuleSchema>;
export type ValidatedFamilyMember = z.infer<typeof FamilyMemberSchema>;
export type ValidatedLegacySettings = z.infer<typeof LegacySettingsSchema>;
export type ValidatedFeedItem = z.infer<typeof FeedItemSchema>;
export type ValidatedVeoGeneration = z.infer<typeof VeoGenerationSchema>;
export type ValidatedElevenLabsVoice = z.infer<typeof ElevenLabsVoiceSchema>;
export type ValidatedBackupData = z.infer<typeof BackupDataSchema>;

// --- Validation Helper ---

export function validateWithSchema<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; error: z.ZodError } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}

// --- Safe Parse with Default ---

export function safeParseWithDefault<T>(schema: z.ZodSchema<T>, data: unknown, defaultValue: T): T {
  const result = schema.safeParse(data);
  if (result.success) {
    return result.data;
  }
  console.warn('Validation failed, using default:', result.error.errors);
  return defaultValue;
}
