import { Component, Suspense } from 'react'
import type { ReactNode } from 'react'

export interface User {
  id: string
  name: string
}

export interface Resource<T> {
  /** The wrapped promise — created once, before render, identity stable. */
  promise: Promise<T>
  /**
   * The Suspense protocol in one method: throws the promise while pending
   * (React catches it and shows the nearest fallback), returns the value once
   * fulfilled, throws the rejection reason once rejected (caught by the
   * nearest error boundary). React 19's `use()` formalizes exactly this.
   */
  read: () => T
}

/**
 * Subscribes to the promise ONCE at creation and mirrors its settled state
 * into synchronous fields. `read()` never creates a promise and never adds a
 * listener — render can call it any number of times. The status lives in the
 * closure (not component state), so a settled resource renders synchronously
 * on any later mount: no refetch, no fallback flash.
 */
export function makeResource<T>(promise: Promise<T>): Resource<T> {
  let status: 'pending' | 'fulfilled' | 'rejected' = 'pending'
  let value: T
  let reason: unknown

  promise.then(
    (v) => {
      status = 'fulfilled'
      value = v
    },
    (r) => {
      status = 'rejected'
      reason = r
    },
  )

  return {
    promise,
    read() {
      if (status === 'pending') throw promise
      if (status === 'rejected') throw reason
      return value
    },
  }
}

export interface ErrorBoundaryProps {
  fallback: (error: unknown) => ReactNode
  children: ReactNode
}

interface ErrorBoundaryState {
  error: unknown
  hasError: boolean
}

/**
 * GIVEN — plumbing, not the teaching point of this exercise (writing one from
 * scratch, plus retry/reset, is senior/05's job). Renders `children`; when a
 * descendant throws during render — including a promise rejection surfaced by
 * `read()`/`use()` — renders `fallback(error)` instead.
 */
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

  override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback(this.state.error)
    }
    return this.props.children
  }
}

/**
 * Reads the resource and renders the user's name. It never renders a spinner
 * itself — while the resource is pending, `read()` throws and the nearest
 * <Suspense> above shows its fallback. (`use(resource.promise)` is an equally
 * valid mechanism; the tests pin what renders, not how.)
 */
export function UserCard({
  resource,
}: {
  resource: Resource<User>
}): ReactNode {
  const user = resource.read()
  return <p>{user.name}</p>
}

/**
 * The shell: boundary outside, Suspense inside, reader at the bottom. Order
 * matters — a rejection thrown by UserCard must pass THROUGH the Suspense
 * (which only catches thenables) up to the boundary.
 */
export function UserSection({
  resource,
}: {
  resource: Resource<User>
}): ReactNode {
  return (
    <ErrorBoundary
      fallback={(error) => (
        <div role="alert">
          {error instanceof Error ? error.message : String(error)}
        </div>
      )}
    >
      <Suspense fallback={<div role="status">Loading…</div>}>
        <UserCard resource={resource} />
      </Suspense>
    </ErrorBoundary>
  )
}
