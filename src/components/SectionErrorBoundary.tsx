import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface SectionErrorBoundaryProps {
  children: React.ReactNode;
  label?: string;
  resetKey?: string | number;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: SectionErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error) {
    console.error(`[SectionErrorBoundary:${this.props.label || 'section'}]`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-rose-500/30 p-4 text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-rose-500 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Bagian {this.props.label || 'ini'} gagal dimuat sementara.
            </span>
          </div>
          <div>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="min-h-[36px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1E2230] dark:hover:bg-[#272C3D] text-xs font-bold text-slate-800 dark:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
