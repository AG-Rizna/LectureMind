import { Component, type ErrorInfo, type ReactNode } from 'react';
import BrandMark from './BrandMark';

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
        <div className="min-h-screen bg-[#F2FAFA] text-[#172B3A] flex items-center justify-center p-6">
          <div className="lm-card rounded-2xl max-w-md w-full p-8 text-center space-y-4">
            <div className="flex justify-center">
              <BrandMark size="lg" />
            </div>
            <h1 className="text-xl font-bold text-[#172B3A]">Something went wrong</h1>
            <p className="text-sm text-[#64748B]">
              The page ran into an unexpected display error. Reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="lm-btn-primary px-5 py-2.5 rounded-xl text-sm"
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
