import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen aqua-canvas text-[#082F49] flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl max-w-md w-full p-8 text-center space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#06B6D4] via-[#0EA5E9] to-[#0284C7] text-white flex items-center justify-center mx-auto shadow-[0_6px_22px_rgba(6,182,212,0.4)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-[#082F49]">Something went wrong</h1>
            <p className="text-sm text-[#164E63]">
              The page ran into an unexpected display error. Reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-aqua px-5 py-2.5 rounded-xl text-sm"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
