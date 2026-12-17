import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyMessage = 'The System encountered an unexpected error.';
    try {
      const parsed = JSON.parse(this.state.errorMessage) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        friendlyMessage = `Cloud sync interrupted (${parsed.operationType ?? 'operation'}): ${parsed.error}`;
      }
    } catch {
      if (this.state.errorMessage) {
        friendlyMessage = this.state.errorMessage;
      }
    }

    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#0A0814] text-[#F8F5FF] p-6">
        <div className="w-full max-w-[360px] rounded-2xl border border-[#8B5CF6]/40 bg-[#120A24] p-5 flex flex-col gap-3 text-center">
          <span className="text-[11px] font-black tracking-[0.2em] text-[#FDE68A] uppercase">
            SYSTEM RECOVERY
          </span>
          <p className="text-xs text-[#CBD5E1] leading-relaxed break-words">{friendlyMessage}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-10 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6] text-xs font-black tracking-wider text-white uppercase cursor-pointer"
          >
            Reload System
          </button>
        </div>
      </div>
    );
  }
}
