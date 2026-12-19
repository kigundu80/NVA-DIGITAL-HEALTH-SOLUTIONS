import React from 'react';
import { NVA_LOGO_URL } from './Primitives.tsx';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error?.message || 'An unexpected rendering issue occurred.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === 'string' && parsed.operationType) {
        readable = `Data access error (${parsed.operationType}${parsed.path ? ` on ${parsed.path}` : ''}): ${parsed.error}`;
      }
    } catch {
      // plain error message
    }
    return {
      hasError: true,
      errorMessage: readable,
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('NVA UI ErrorBoundary caught error:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F3F7F4] dark:bg-[#060D0A] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 space-y-4 text-center">
            <img
              src={NVA_LOGO_URL}
              alt="NVA Digital Health Solutions"
              className="h-12 w-auto mx-auto object-contain rounded bg-white p-1"
            />
            <div className="space-y-1">
              <h1 className="font-display text-lg font-bold text-[#123F30] dark:text-[#6EE7A8]">
                Workspace Recovery Required
              </h1>
              <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                {this.state.errorMessage || 'A temporary display error interrupted this view.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-medium bg-[#123F30] text-white hover:bg-[#1a5642] cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
