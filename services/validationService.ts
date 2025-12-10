import { z } from 'zod';

// ==================== AUTH SCHEMAS ====================

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const SignupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const PasswordResetSchema = z.object({
  email: z.string().email('Invalid email address'),
});

// ==================== PROFILE SCHEMAS ====================

export const ProfileSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  bio: z.string().max(500, 'Bio is too long').optional(),
  email: z.string().email('Invalid email address'),
  avatar_url: z.string().url('Invalid URL').optional().or(z.literal('')),
  personality_archetype: z.string().optional(),
  personality_traits: z.record(z.any()).optional(),
  is_public: z.boolean().optional(),
});

// ==================== JOURNAL SCHEMAS ====================

export const JournalEntrySchema = z.object({
  title: z.string().max(200, 'Title is too long').optional(),
  content: z.string().min(1, 'Content is required').max(5000, 'Content is too long'),
  tags: z.array(z.string()).optional(),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    address: z.string().optional(),
  }).optional(),
  mood: z.string().max(50, 'Mood is too long').optional(),
});

// ==================== CAPSULE SCHEMAS ====================

export const MemoryCapsuleSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title is too long'),
  content: z.string().min(1, 'Content is required').max(5000, 'Content is too long'),
  media_urls: z.array(z.string().url('Invalid URL')).optional(),
  unlock_date: z.string().datetime('Invalid date format'),
  recipients: z.array(z.string().email('Invalid email address')).optional(),
});

// ==================== FAMILY SCHEMAS ====================

export const FamilyMemberSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  relationship: z.string().min(1, 'Relationship is required').max(100),
  birth_year: z.number().int().min(1800).max(new Date().getFullYear()).optional(),
  avatar_url: z.string().url('Invalid URL').optional().or(z.literal('')),
  bio: z.string().max(500, 'Bio is too long').optional(),
});

// ==================== LEGACY SETTINGS SCHEMAS ====================

export const LegacySettingsSchema = z.object({
  post_mortem_contact_email: z.string().email('Invalid email address').optional(),
  notification_email: z.string().email('Invalid email address').optional(),
  visibility_setting: z.enum(['private', 'family', 'public']).default('private'),
  allow_ai_continuation: z.boolean().default(false),
  legacy_message: z.string().max(2000, 'Message is too long').optional(),
});

// ==================== VOICE PREFERENCES SCHEMAS ====================

export const VoicePreferencesSchema = z.object({
  preferred_voice_id: z.string().optional(),
  voice_provider: z.enum(['elevenlabs', 'gemini']).default('elevenlabs'),
  voice_name: z.string().optional(),
  elevenlabs_api_key: z.string().optional(),
  voice_cloning_sample_urls: z.array(z.string().url()).optional(),
});

// ==================== ONBOARDING SCHEMAS ====================

export const OnboardingAnswersSchema = z.object({
  answers: z.array(z.string()).length(5, 'All 5 questions must be answered'),
});

// ==================== CHAT SCHEMAS ====================

export const ChatMessageSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(2000, 'Message is too long'),
  role: z.enum(['user', 'assistant']),
});

// ==================== VALIDATION UTILITY FUNCTIONS ====================

export class ValidationError extends Error {
  public errors: Record<string, string>;

  constructor(errors: Record<string, string>) {
    const message = Object.values(errors).join(', ');
    super(message);
    this.errors = errors;
  }
}

export function validateData<T>(schema: z.ZodSchema, data: unknown): T {
  try {
    return schema.parse(data) as T;
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach((err) => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      throw new ValidationError(errors);
    }
    throw error;
  }
}

export function validateDataSafe<T>(schema: z.ZodSchema, data: unknown): { data: T | null; errors: Record<string, string> | null } {
  try {
    return { data: schema.parse(data) as T, errors: null };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach((err) => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      return { data: null, errors };
    }
    return { data: null, errors: { general: 'Unknown validation error' } };
  }
}

// ==================== INPUT SANITIZATION ====================

/**
 * Sanitize string input to prevent XSS attacks
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') return '';

  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Sanitize object recursively
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  const sanitized: any = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'string' ? sanitizeString(item) : item
      );
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized as T;
}

/**
 * Validate and sanitize email
 */
export function validateEmail(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

  if (!emailRegex.test(trimmed)) {
    return null;
  }

  return trimmed;
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(password: string): { valid: boolean; feedback: string } {
  if (password.length < 8) {
    return { valid: false, feedback: 'Password must be at least 8 characters' };
  }

  if (!/[A-Z]/.test(password)) {
    return { valid: false, feedback: 'Password must include uppercase letter' };
  }

  if (!/[a-z]/.test(password)) {
    return { valid: false, feedback: 'Password must include lowercase letter' };
  }

  if (!/[0-9]/.test(password)) {
    return { valid: false, feedback: 'Password must include number' };
  }

  return { valid: true, feedback: 'Password is strong' };
}
