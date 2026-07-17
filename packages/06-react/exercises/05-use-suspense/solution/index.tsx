import { Component, Suspense, use } from 'react'
import type { ReactNode } from 'react'

export interface User {
  id: string
  name: string
}

export interface Resource<T> {
  read: () => Promise<T>
  invalidate: () => void
}

/**
 * A closure-based promise cache. The `promise` variable lives outside any
 * component, so `read()` hands back the SAME promise on every render until
 * `invalidate()` clears it — which is exactly what `use()` needs. Recreating
 * the promise in render would suspend forever: every render produces a new,
 * always-pending promise, so React suspends, re-renders, sees another new
 * promise, and loops.
 */
export function createResource<T>(loader: () => Promise<T>): Resource<T> {
  let promise: Promise<T> | null = null
  return {
    read() {
      if (promise === null) promise = loader()
      return promise
    },
    invalidate() {
      promise = null
    },
  }
}

export interface ErrorBoundaryProps {
  fallback: (error: unknown, retry: () => void) => ReactNode
  children: ReactNode
}

interface ErrorBoundaryState {
  error: unknown
  hasError: boolean
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { error: null, hasError: false }
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error, hasError: true }
  }

  retry = (): void => {
    this.setState({ error: null, hasError: false })
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback(this.state.error, this.retry)
    }
    return this.props.children
  }
}

export function UserProfile({
  resource,
}: {
  resource: Resource<User>
}): ReactNode {
  // Suspends while pending, throws on rejection (caught by the boundary),
  // returns the value once resolved. read() gives us the stable promise.
  const user = use(resource.read())
  return <div>{user.name}</div>
}

export function UserPage({
  resource,
}: {
  resource: Resource<User>
}): ReactNode {
  return (
    <ErrorBoundary
      fallback={(error, retry) => (
        <div role="alert">
          <p>{error instanceof Error ? error.message : String(error)}</p>
          <button
            type="button"
            onClick={() => {
              // Invalidate FIRST: resetting alone would re-read the same
              // cached (rejected) promise and fail identically. Dropping the
              // cache is what makes retry actually refetch.
              resource.invalidate()
              retry()
            }}
          >
            Retry
          </button>
        </div>
      )}
    >
      <Suspense fallback={<div role="status">Loading…</div>}>
        <UserProfile resource={resource} />
      </Suspense>
    </ErrorBoundary>
  )
}
