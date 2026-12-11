import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('NEXORA ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          parsedMsg = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'resource'})`;
        }
      } catch {
        // Keep raw message
      }

      return (
        <div className="min-h-screen bg-[#08090D] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl bg-[#171923] border border-white/10 p-8 space-y-5">
            <h1 className="font-display text-2xl font-semibold text-white">
              Something interrupted this view
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{parsedMsg}</p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
