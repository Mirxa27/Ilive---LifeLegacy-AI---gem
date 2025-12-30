import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Standard React Error Boundary for catching rendering errors in children.
 * Robust implementation to avoid 'incorrectly extends base class' errors.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  // Explicitly typing state for strict class property initialization
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  // Explicitly declare props to avoid TS error "Property 'props' does not exist on type 'ErrorBoundary'"
  public props: ErrorBoundaryProps;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    const { hasError, error } = this.state;

    if (hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-6 animate-fade-in">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-slate-200">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold font-serif mb-2 text-slate-900">Something went wrong</h1>
            <p className="text-slate-500 mb-6 text-sm leading-relaxed">
              We encountered an unexpected error. Our team has been notified.
            </p>
            <div className="bg-slate-50 p-4 rounded-xl text-xs text-left font-mono text-slate-600 mb-6 overflow-auto max-h-32 border border-slate-200 scrollbar-hide">
                {error?.message}
            </div>
            <div className="space-y-3">
                <button
                onClick={() => window.location.reload()}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                <RefreshCw className="w-4 h-4" /> Reload Application
                </button>
                <button
                onClick={() => window.location.href = '/'}
                className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                <Home className="w-4 h-4" /> Return Home
                </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;