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

/**
 * TODO: model the full async-resource state machine as a DISCRIMINATED UNION of
 * the four states above, keyed on `status`, so that illegal states are
 * unrepresentable and narrowing on `status` gives you the exact member. The
 * placeholder below is a loose object that compiles but discriminates nothing —
 * the type-level test fails until you make it a real union of the four states.
 */
export type RemoteData<T, E> = { status: string } & Record<string, unknown>

/**
 * TODO: model the events that drive the machine as a discriminated union keyed
 * on `type` (`FETCH` carries `startedAt`; `RESOLVE` carries `data`/`fetchedAt`;
 * `REJECT` carries `error`; `RESET` carries nothing). The placeholder is loose.
 */
export type RemoteEvent<T, E> = { type: string } & Record<string, unknown>

/**
 * TODO: `fold`'s handlers — one per state, each receiving ITS narrowed member
 * (e.g. `success` gets a `SuccessState<T>`). The placeholder accepts anything;
 * the type-level test pins the per-handler argument types.
 */
export interface Handlers<T, E, R> {
  idle: (...args: any[]) => R
  loading: (...args: any[]) => R
  success: (...args: any[]) => R
  failure: (...args: any[]) => R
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

/**
 * True once the resource has settled (success or failure).
 *
 * TODO: make this a type GUARD — its return should be a `state is …` predicate
 * that narrows to the settled members, so a caller inside an `if (isSettled(s))`
 * can read `s.data`/`s.error` without a further check. The plain `boolean` below
 * narrows nothing; the type-level test pins the guard.
 */
export function isSettled<T, E>(state: RemoteData<T, E>): boolean {
  throw new Error('Not implemented')
}
