import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/src/components/ui/Primitives';

interface Props {
  widgetName: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class WidgetErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected widget error' };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full flex-col items-center justify-center p-4 text-center">
          <AlertTriangle className="mb-2 h-5 w-5 text-[var(--status-error)]" />
          <p className="text-xs font-medium text-[var(--text-primary)]">
            {this.props.widgetName} encountered an issue
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{this.state.message}</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reload Widget
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
