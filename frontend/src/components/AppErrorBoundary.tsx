import { Component, ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Optional custom fallback UI */
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  errorMessage: string
}

/**
 * AppErrorBoundary — Catches React render errors and prevents full app crashes.
 * Does NOT expose stack traces to users.
 */
export default class AppErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log to console in development; in production wire to monitoring service
    console.error('[AppErrorBoundary] Component error:', error.message)
    console.error('[AppErrorBoundary] Component stack:', info.componentStack)
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '400px',
            padding: '3rem',
            textAlign: 'center',
          }}
        >
          <div style={{
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '16px',
            padding: '2.5rem',
            maxWidth: '480px',
            width: '100%',
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⚠️</div>
            <h2 style={{
              fontSize: '1.2rem',
              fontWeight: 800,
              color: '#991B1B',
              marginBottom: '0.75rem',
            }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: '0.9rem', color: '#7F1D1D', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              This section encountered an unexpected error. Your data is not affected.
            </p>
            <button
              className="btn btn-primary"
              onClick={this.handleRetry}
              autoFocus
              aria-label="Retry loading this section"
            >
              Try Again
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
