import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Bloomora ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let displayMsg = 'Something unexpected happened while loading this page.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed && parsed.error) {
          displayMsg = `Access or data synchronization error (${parsed.operationType || 'read'}): ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          displayMsg = this.state.message;
        }
      }

      return (
        <div
          role="alert"
          className="min-h-screen bg-[#080611] text-white flex items-center justify-center px-6 py-16"
        >
          <div className="max-w-lg w-full rounded-2xl bg-[#100B21] border border-[#C9BDD9]/15 p-8 text-center space-y-5">
            <h1 className="font-display text-2xl font-semibold text-white">
              We hit a cosmic interruption
            </h1>
            <p className="text-sm text-[#C9BDD9] leading-relaxed">{displayMsg}</p>
            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-lg bg-[#9671C7] hover:bg-[#825cb8] text-white text-sm font-medium transition-colors"
              >
                Reload Page
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-5 py-2.5 rounded-lg border border-[#C9BDD9]/25 hover:border-[#C9BDD9]/50 text-[#C9BDD9] hover:text-white text-sm font-medium transition-colors"
              >
                Return Home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
