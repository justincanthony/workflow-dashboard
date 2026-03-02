// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------
// React error boundary that catches render errors in its subtree and
// displays the shared ErrorState component with a "Something went wrong"
// message and a retry action that resets internal state.
//
// This is a class component because React provides no hook equivalent for
// componentDidCatch / getDerivedStateFromError. This is the one exception
// to the arrow-function convention in AGENTS.md, forced by React's API.
// ---------------------------------------------------------------------------

import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

import ErrorState from '../ErrorState';
import { ErrorBoundaryTestIds as tid } from './ErrorBoundaryTestIds';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log for debugging — intentionally not dispatched to app state.
    console.error('ErrorBoundary caught:', error, info);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div data-testid={tid.wrapper}>
          <ErrorState
            message="Something went wrong"
            onRetry={this.handleReset}
          />
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
