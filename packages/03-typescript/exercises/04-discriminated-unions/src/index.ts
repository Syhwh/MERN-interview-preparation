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
 * Apply an event to the current state per the transition table (see README).
 * Illegal transitions return the same state reference unchanged.
 */
export function reducer<T, E>(
  state: RemoteData<T, E>,
  event: RemoteEvent<T, E>,
): RemoteData<T, E> {
  throw new Error('Not implemented')
}

/** Total pattern-match over the state, returning the handlers' common R. */
export function fold<T, E, R>(state: RemoteData<T, E>, handlers: Handlers<T, E, R>): R {
  throw new Error('Not implemented')
}

/** Type guard: true once the resource has settled (success or failure). */
export function isSettled<T, E>(
  state: RemoteData<T, E>,
): state is SuccessState<T> | FailureState<E> {
  throw new Error('Not implemented')
}
