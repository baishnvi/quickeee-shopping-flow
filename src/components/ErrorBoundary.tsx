import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Last line of defence: shows a friendly recovery screen instead of a blank page. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Nimbu crashed unexpectedly:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="fatal-screen">
        <div className="fatal-card">
          <p className="eyebrow">A LITTLE SPILL IN THE AISLE</p>
          <h1>Something went sideways.</h1>
          <p>
            Don't worry — your bag is saved on this device. Reload the page and you'll be right
            back where you left off.
          </p>
          <button type="button" className="btn btn--primary btn--lg" onClick={() => window.location.reload()}>
            Reload Nimbu
          </button>
        </div>
      </div>
    );
  }
}
