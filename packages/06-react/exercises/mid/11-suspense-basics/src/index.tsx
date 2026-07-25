import { Component } from 'react'
import type { ReactNode } from 'react'

export interface User {
  id: string
  name: string
}

export interface Resource<T> {
  /** The wrapped promise — created once, before render, identity stable. */
  promise: Promise<T>
  /**
   * The Suspense protocol in one method: throws the promise while pending,
   * returns the value once fulfilled, throws the rejection reason once
   * rejected. React 19's `use()` formalizes exactly this.
   */
  read: () => T
}

/**
 * Wrap an in-flight promise in a readable resource. Subscribe to the promise
 * ONCE here and mirror its settled state into synchronous fields so `read()`
 * can answer without creating promises or adding listeners. See README.md.
 */
export function makeResource<T>(promise: Promise<T>): Resource<T> {
  throw new Error('Not implemented')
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
 * `read()`/`use()` — renders `fallback(error)` instead. Do not modify.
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
 * Reads the resource and renders the user's name. Never renders a spinner
 * itself — while pending, reading suspends and the nearest <Suspense> above
 * shows its fallback. `resource.read()` or `use(resource.promise)` are both
 * acceptable; the tests pin what renders, not the mechanism.
 */
export function UserCard(_props: { resource: Resource<User> }): ReactNode {
  throw new Error('Not implemented')
}

/**
 * The shell: ErrorBoundary (fallback: element with role="alert" containing
 * the error message) wrapping <Suspense> (fallback: element with
 * role="status" and the text `Loading…`) wrapping UserCard.
 */
export function UserSection(_props: { resource: Resource<User> }): ReactNode {
  throw new Error('Not implemented')
}
