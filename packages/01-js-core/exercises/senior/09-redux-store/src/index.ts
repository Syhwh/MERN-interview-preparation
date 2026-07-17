// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A from-scratch Redux: store + enhancer/middleware system. No `redux` dependency.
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

/** The minimal store surface a middleware receives. */
export interface MiddlewareAPI {
  getState(): unknown
  dispatch(action: unknown): unknown
}

export type Middleware = (
  api: MiddlewareAPI,
) => (next: (action: unknown) => unknown) => (action: unknown) => unknown

/** A store creator: the shape `createStore` itself satisfies. */
export type StoreCreator = <S, A extends Action = AnyAction>(
  reducer: Reducer<S, A>,
  preloadedState?: S,
) => Store<S, A>

/** A store enhancer wraps a store creator to augment the store it produces. */
export type StoreEnhancer = (next: StoreCreator) => StoreCreator

/**
 * Compose single-argument functions right-to-left: `compose(f, g, h)(x)` is
 * `f(g(h(x)))`. `compose()` returns the identity function; `compose(f)` is `f`.
 */
export function compose(
  ...fns: Array<(...args: any[]) => unknown>
): (...args: any[]) => unknown {
  void fns
  throw new Error('Not implemented')
}

/**
 * Create a store. If `preloadedState` is a function and `enhancer` is omitted,
 * treat `preloadedState` as the enhancer. When an enhancer is present, return
 * `enhancer(createStore)(reducer, preloadedState)`.
 */
export function createStore<S, A extends Action = AnyAction>(
  reducer: Reducer<S, A>,
  preloadedState?: S | StoreEnhancer,
  enhancer?: StoreEnhancer,
): Store<S, A> {
  void reducer
  void preloadedState
  void enhancer
  throw new Error('Not implemented')
}

/**
 * A store enhancer that wraps `dispatch` in a chain of middlewares. The
 * `dispatch` handed to middlewares routes through the full chain; calling it
 * during middleware construction throws.
 */
export function applyMiddleware(...middlewares: Middleware[]): StoreEnhancer {
  void middlewares
  throw new Error('Not implemented')
}

/**
 * Redux Thunk: if an action is a function, call it with `(dispatch, getState)`
 * and return its result; otherwise pass it along with `next(action)`.
 */
export const thunk: Middleware = () => {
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
