import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Klorix Stock runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080417] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-pink-500/30 bg-[#120a2c] p-6 text-center shadow-2xl">
            <img
              src="./logo.png"
              alt="Klorix Stock"
              className="w-12 h-12 object-contain mx-auto mb-4"
            />
            <h1 className="text-lg font-bold text-white mb-2">
              পেজটি লোড করতে সমস্যা হয়েছে
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#ff1a75] hover:bg-[#e61568] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              আবার লোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
