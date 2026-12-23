import { QueryErrorResetBoundary } from '@tanstack/react-query'
import { Component, Suspense, type ReactNode } from 'react'

import { Button } from '@/ui-lib/primitives/button'

interface ErrorBoundaryProps {
  title: string
  onRetry: () => void
  resetKey?: string
  children: ReactNode
}

class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  retry = () => {
    this.props.onRetry()
    this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="grid justify-items-center gap-3 p-6 text-center text-sm">
        <p>{this.props.title}</p>
        <Button variant="outline" onClick={this.retry}>
          Try again
        </Button>
      </div>
    )
  }
}

/** Wraps one section of a page, so a slow or failed section doesn't affect the others. */
export function SectionBoundary({
  skeleton,
  errorTitle,
  resetKey,
  children,
}: {
  skeleton: ReactNode
  /** What went wrong, such as "Couldn't load prices". */
  errorTitle: string
  /** What the section shows, such as the market. An error goes away when it changes. */
  resetKey?: string
  children: ReactNode
}) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary title={errorTitle} onRetry={reset} resetKey={resetKey}>
          <Suspense fallback={skeleton}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
