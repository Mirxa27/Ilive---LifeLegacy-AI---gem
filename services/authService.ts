import {
  signInWithPassword,
  signUp,
  signOut,
  getAuthUser,
  resetPassword,
  onAuthStateChange,
  supabase,
} from './supabaseClient';

export interface AuthUser {
  id: string;
  email: string;
  created_at: string;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: AuthUser;
}

class AuthService {
  /**
   * Sign up a new user with email and password
   */
  async signup(email: string, password: string): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      throw new Error(error.message || 'Signup failed');
    }

    if (!data.session) {
      throw new Error('No session returned after signup');
    }

    return this.formatSession(data.session);
  }

  /**
   * Sign in with email and password
   */
  async login(email: string, password: string): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(error.message || 'Login failed');
    }

    if (!data.session) {
      throw new Error('No session returned after login');
    }

    return this.formatSession(data.session);
  }

  /**
   * Sign out the current user
   */
  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message || 'Logout failed');
    }
  }

  /**
   * Get the current authenticated user
   */
  async getCurrentUser(): Promise<AuthUser | null> {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      return null;
    }

    return {
      id: data.user.id,
      email: data.user.email || '',
      created_at: data.user.created_at,
    };
  }

  /**
   * Get the current session
   */
  async getSession(): Promise<AuthSession | null> {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
      return null;
    }

    return this.formatSession(data.session);
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const user = await this.getCurrentUser();
    return user !== null;
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}?view=reset-password`,
    });

    if (error) {
      throw new Error(error.message || 'Password reset request failed');
    }
  }

  /**
   * Update password with reset token
   */
  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new Error(error.message || 'Password update failed');
    }
  }

  /**
   * Subscribe to authentication state changes
   */
  onAuthStateChanged(
    callback: (event: string, session: AuthSession | null) => void
  ): { unsubscribe: () => void } {
    const { data } = onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        callback(event, null);
      } else if (session) {
        callback(event, this.formatSession(session));
      }
    });

    return {
      unsubscribe: () => {
        data?.subscription?.unsubscribe();
      },
    };
  }

  /**
   * Verify email token (for email confirmation flow if enabled)
   */
  async verifyOtp(email: string, token: string, type: 'signup' | 'recovery' | 'invite' | 'magiclink' = 'signup'): Promise<AuthSession> {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type,
    });

    if (error) {
      throw new Error(error.message || 'OTP verification failed');
    }

    if (!data.session) {
      throw new Error('No session returned after OTP verification');
    }

    return this.formatSession(data.session);
  }

  /**
   * Refresh the current session
   */
  async refreshSession(): Promise<AuthSession | null> {
    const { data, error } = await supabase.auth.refreshSession();

    if (error || !data.session) {
      return null;
    }

    return this.formatSession(data.session);
  }

  /**
   * Helper to format Supabase session to AuthSession
   */
  private formatSession(session: any): AuthSession {
    return {
      access_token: session.access_token,
      refresh_token: session.refresh_token || '',
      expires_in: session.expires_in || 3600,
      token_type: session.token_type || 'Bearer',
      user: {
        id: session.user.id,
        email: session.user.email || '',
        created_at: session.user.created_at,
      },
    };
  }
}

export default new AuthService();
