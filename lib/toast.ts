/**
 * Toast notification utility
 * Provides consistent toast notifications across the app
 */

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastOptions {
  text: string;
  type?: ToastType;
  duration?: number;
}

const TOAST_COLORS: Record<ToastType, string> = {
  success: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  error: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
  warning: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
  info: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
};

const TOAST_DEFAULTS = {
  duration: 4000,
  gravity: 'bottom' as const,
  position: 'center' as const,
  stopOnFocus: true,
  className: 'toast-notification',
  style: {
    borderRadius: '12px',
    padding: '12px 20px',
    fontSize: '14px',
    fontWeight: '500',
    boxShadow: '0 10px 40px -10px rgba(0,0,0,0.3)',
    maxWidth: '90vw'
  }
};

/**
 * Show a toast notification
 */
export function showToast({ text, type = 'info', duration = TOAST_DEFAULTS.duration }: ToastOptions): void {
  if (typeof window === 'undefined') return;
  
  const Toastify = window.Toastify;
  if (!Toastify) {
    console.warn('Toastify not loaded - falling back to console');
    console[type === 'error' ? 'error' : type === 'warning' ? 'warn' : 'log'](text);
    return;
  }

  Toastify({
    text,
    duration,
    gravity: TOAST_DEFAULTS.gravity,
    position: TOAST_DEFAULTS.position,
    stopOnFocus: TOAST_DEFAULTS.stopOnFocus,
    style: {
      ...TOAST_DEFAULTS.style,
      background: TOAST_COLORS[type]
    }
  }).showToast();
}

/**
 * Convenience methods for each toast type
 */
export const toast = {
  success: (text: string, duration?: number) => showToast({ text, type: 'success', duration }),
  error: (text: string, duration?: number) => showToast({ text, type: 'error', duration }),
  warning: (text: string, duration?: number) => showToast({ text, type: 'warning', duration }),
  info: (text: string, duration?: number) => showToast({ text, type: 'info', duration }),
  
  /**
   * Show error toast from Error object
   */
  fromError: (error: unknown, fallbackMessage = 'An error occurred') => {
    const message = error instanceof Error ? error.message : fallbackMessage;
    showToast({ text: message, type: 'error' });
  },
  
  /**
   * Promise-based toast - shows loading, then success/error
   */
  promise: async <T>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error: string }
  ): Promise<T> => {
    showToast({ text: messages.loading, type: 'info', duration: 2000 });
    
    try {
      const result = await promise;
      showToast({ text: messages.success, type: 'success' });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : messages.error;
      showToast({ text: errorMessage, type: 'error' });
      throw error;
    }
  }
};

export default toast;
