import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { backupRepo } from '@/src/database/repositories';

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = async () => {
    try {
      await backupRepo.clearAllLocalData(true);
    } catch {
      // Ignore IndexedDB errors during emergency reset
    }
    try {
      localStorage.clear();
    } catch {
      // Ignore storage restrictions
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-main)] p-6 text-[var(--text-primary)]">
          <div className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-error)]/15 text-[var(--status-error)]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-base font-bold text-[var(--text-primary)]">
                  DevSpace encountered an unexpected error
                </h1>
                <p className="text-xs text-[var(--text-secondary)]">
                  Your workspace shell could not render cleanly.
                </p>
              </div>
            </div>

            <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 font-mono text-xs text-[var(--text-secondary)] break-words">
              {this.state.message}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reload DevSpace
              </button>
              <button
                type="button"
                onClick={() => void this.handleResetAndReload()}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs font-medium text-[var(--status-error)] hover:bg-[var(--bg-surface)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset Local Data
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
