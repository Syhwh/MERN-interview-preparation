import { Component } from 'react'
import type { ReactNode } from 'react'

export interface User {
  id: string
  name: string
}

export interface Resource<T> {
  /** Returns a promise whose identity is stable until invalidate(). */
  read: () => Promise<T>
  /** Clears the cache; the next read() re-runs the loader. */
  invalidate: () => void
}

/**
 * A stable promise cache so `use()` doesn't loop. See README.md.
 */
export function createResource<T>(loader: () => Promise<T>): Resource<T> {
  throw new Error('Not implemented')
}

export interface ErrorBoundaryProps {
  fallback: (error: unknown, retry: () => void) => ReactNode
  children: ReactNode
}

interface ErrorBoundaryState {
  error: unknown
  hasError: boolean
}

/**
 * Renders `children`; on a thrown error (including a rejection surfaced by
 * `use()`), renders `fallback(error, retry)`. `retry()` resets the boundary.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { error: null, hasError: false }
  }

  override render(): ReactNode {
    throw new Error('Not implemented')
  }
}

/**
 * Reads `resource` via `use()` and renders the user's name. Assumes it is
 * rendered inside a <Suspense>.
 */
export function UserProfile(_props: { resource: Resource<User> }): ReactNode {
  throw new Error('Not implemented')
}

/**
 * Wires ErrorBoundary + Suspense (fallback role="status" "Loading…") around
 * UserProfile; retry invalidates the resource then resets the boundary.
 */
export function UserPage(_props: { resource: Resource<User> }): ReactNode {
  throw new Error('Not implemented')
}
