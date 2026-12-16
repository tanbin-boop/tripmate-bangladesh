import { Compass, RefreshCw } from 'lucide-react'
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info)
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <main className="grid min-h-screen place-items-center bg-canvas px-4 py-16">
        <div className="w-full max-w-lg rounded-[1.75rem] border border-line bg-surface p-8 text-center shadow-card sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lime-soft text-brand">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-[24px] font-extrabold tracking-[-0.04em]">
            Something went off-route.
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
            The page hit an unexpected error. Reloading usually fixes it. Your saved trips are
            safe.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn btn-dark btn-sm"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Reload page
            </button>
            <a href="/" className="btn btn-light btn-sm">
              Back to home
            </a>
          </div>
        </div>
      </main>
    )
  }
}
