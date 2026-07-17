// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A from-scratch Redux-style store. No `redux` dependency.
 *
 * See README.md for the full contract.
 */

export interface Action<T extends string = string> {
  type: T
}

/** An action with a string `type` plus any additional payload fields. */
export type AnyAction = Action & { [extra: string]: unknown }

export type Reducer<S = unknown, A extends Action = AnyAction> = (
  state: S | undefined,
  action: A,
) => S

export type Listener = () => void
export type Unsubscribe = () => void

export interface Store<S = unknown, A extends Action = AnyAction> {
  getState(): S
  dispatch(action: A): A
  subscribe(listener: Listener): Unsubscribe
  replaceReducer(next: Reducer<S, A>): void
}

/** Maps a state shape to an object of per-slice reducers. */
export type ReducersMapObject<S = unknown, A extends Action = AnyAction> = {
  [K in keyof S]: Reducer<S[K], A>
}

/**
 * Create a store holding the state tree produced by `reducer`. On creation the
 * store dispatches a private init action so every reducer produces its default
 * state.
 */
export function createStore<S, A extends Action = AnyAction>(
  reducer: Reducer<S, A>,
  preloadedState?: S,
): Store<S, A> {
  void reducer
  void preloadedState
  throw new Error('Not implemented')
}

/**
 * Turn an object whose values are reducers into a single reducer over the
 * combined state tree. Must preserve state identity when no slice changed and
 * throw if any slice reducer returns `undefined`.
 */
export function combineReducers<S, A extends Action = AnyAction>(
  reducers: ReducersMapObject<S, A>,
): Reducer<S, A> {
  void reducers
  throw new Error('Not implemented')
}
