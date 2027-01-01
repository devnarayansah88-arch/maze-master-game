import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'app' | 'canvas';
  onRetry?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('MAZE MASTER boundary caught an error:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    if (this.props.onRetry) {
      this.props.onRetry();
    } else if (this.props.variant !== 'canvas') {
      window.location.reload();
    }
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isCanvas = this.props.variant === 'canvas';
    return (
      <div
        role="alert"
        className={`${
          isCanvas ? 'absolute inset-0' : 'fixed inset-0 min-h-screen'
        } z-50 flex items-center justify-center bg-[#161210] text-[#f5efe6] safe-overlay-lg text-center`}
      >
        <div className="max-w-sm w-full rounded-2xl border border-[#d4a652]/35 bg-[#1d1713] p-6 shadow-2xl">
          <h2 className="font-display text-xl font-bold text-[#f8f1e5] mb-2">
            {isCanvas ? '3D Board Unavailable' : 'Something went wrong'}
          </h2>
          <p className="text-sm text-[#c7baa9] mb-5">
            {isCanvas
              ? 'The 3D graphics display hit an unexpected error. Your saved progress is safe.'
              : 'MAZE MASTER encountered an unexpected error. Your saved progress is safe.'}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="w-full min-h-[46px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isCanvas ? 'Reload 3D Board' : 'Reload Game'}</span>
          </button>
        </div>
      </div>
    );
  }
}
