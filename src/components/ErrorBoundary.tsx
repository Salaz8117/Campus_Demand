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

  componentDidCatch(error: Error) {
    console.error('Campus Menu Lab error boundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F1E8] text-[#11100E] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DDD4C2] rounded-2xl p-8">
            <h1 className="font-display text-2xl font-normal tracking-tight mb-2">Something went wrong</h1>
            <p className="text-sm text-[#5E574C] mb-6 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#D95F24] text-[#EAE2D3] text-sm font-medium rounded-lg hover:bg-[#11100E] transition-colors cursor-pointer"
            >
              Reload application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
