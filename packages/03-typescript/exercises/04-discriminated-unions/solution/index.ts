export interface IdleState {
  status: 'idle'
}
export interface LoadingState {
  status: 'loading'
  startedAt: number
}
export interface SuccessState<T> {
  status: 'success'
  data: T
  fetchedAt: number
}
export interface FailureState<E> {
  status: 'failure'
  error: E
  retries: number
}

/** The full async-resource state machine. Illegal states are unrepresentable. */
export type RemoteData<T, E> =
  | IdleState
  | LoadingState
  | SuccessState<T>
  | FailureState<E>

/** Events that drive the state machine. */
export type RemoteEvent<T, E> =
  | { type: 'FETCH'; startedAt: number }
  | { type: 'RESOLVE'; data: T; fetchedAt: number }
  | { type: 'REJECT'; error: E }
  | { type: 'RESET' }

/** Handlers for `fold` — one per state, each receiving its narrowed member. */
export interface Handlers<T, E, R> {
  idle: () => R
  loading: (state: LoadingState) => R
  success: (state: SuccessState<T>) => R
  failure: (state: FailureState<E>) => R
}

/** Throws on an unexpected value; makes exhaustive switches compiler-checked. */
export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`)
}

/**
 * Apply an event to the current state per the transition table (README).
 *
 * Structure: switch on the event, then decide by current status. Every "ignored"
 * cell returns the SAME `state` reference — a no-op selectors can skip on identity,
 * not a fresh clone. The `default` calls `assertNever(event)`, so a new event
 * variant fails to compile until it is handled here.
 */
export function reducer<T, E>(
  state: RemoteData<T, E>,
  event: RemoteEvent<T, E>,
): RemoteData<T, E> {
  switch (event.type) {
    case 'FETCH':
      // Startable from every state except while already loading.
      return state.status === 'loading'
        ? state
        : { status: 'loading', startedAt: event.startedAt }

    case 'RESOLVE':
      // Only a request in flight (loading) or an existing success can resolve.
      return state.status === 'loading' || state.status === 'success'
        ? { status: 'success', data: event.data, fetchedAt: event.fetchedAt }
        : state

    case 'REJECT':
      if (state.status === 'loading') {
        return { status: 'failure', error: event.error, retries: 0 }
      }
      if (state.status === 'failure') {
        // A repeated failure counts as another retry.
        return { status: 'failure', error: event.error, retries: state.retries + 1 }
      }
      return state // idle / success ignore REJECT

    case 'RESET':
      return { status: 'idle' }

    default:
      // Exhaustiveness anchor: unreachable while every event.type is handled.
      return assertNever(event)
  }
}

/** Total pattern-match over the state, returning the handlers' common R. */
export function fold<T, E, R>(state: RemoteData<T, E>, handlers: Handlers<T, E, R>): R {
  switch (state.status) {
    case 'idle':
      return handlers.idle()
    case 'loading':
      return handlers.loading(state)
    case 'success':
      return handlers.success(state)
    case 'failure':
      return handlers.failure(state)
    default:
      return assertNever(state)
  }
}

/** Type guard: true once the resource has settled (success or failure). */
export function isSettled<T, E>(
  state: RemoteData<T, E>,
): state is SuccessState<T> | FailureState<E> {
  return state.status === 'success' || state.status === 'failure'
}
