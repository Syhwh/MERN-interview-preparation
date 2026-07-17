// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A from-scratch Redux: store + enhancer/middleware system. No `redux` dependency.
 *
 * See README.md for the full contract.
 */

/**
 * Compose single-argument functions right-to-left: `compose(f, g, h)(x)` is
 * `f(g(h(x)))`. `compose()` returns the identity function; `compose(f)` is `f`.
 *
 * @param {...Function} fns - Functions to compose, applied right-to-left.
 * @returns {Function}
 */
export function compose(...fns) {
  void fns
  throw new Error('Not implemented')
}

/**
 * Create a store. `getState`, `dispatch`, `subscribe`, `replaceReducer` behave
 * as in the mid variant. If `preloadedState` is a function and `enhancer` is
 * omitted, treat `preloadedState` as the enhancer. When an enhancer is present,
 * return `enhancer(createStore)(reducer, preloadedState)`.
 *
 * @param {(state: any, action: any) => any} reducer - Root reducer.
 * @param {any} [preloadedState] - Initial state, or the enhancer (overload).
 * @param {Function} [enhancer] - Store enhancer (e.g. `applyMiddleware(...)`).
 * @returns {{
 *   getState: () => any,
 *   dispatch: (action: any) => any,
 *   subscribe: (listener: () => void) => () => void,
 *   replaceReducer: (next: (state: any, action: any) => any) => void,
 * }}
 */
export function createStore(reducer, preloadedState, enhancer) {
  void reducer
  void preloadedState
  void enhancer
  throw new Error('Not implemented')
}

/**
 * A store enhancer that wraps `dispatch` in a chain of middlewares. Each
 * middleware has the signature `({ getState, dispatch }) => next => action`.
 * The `dispatch` handed to middlewares routes through the full chain; calling
 * it during middleware construction throws.
 *
 * @param {...Function} middlewares - Middlewares, applied left-to-right (onion order).
 * @returns {Function} A store enhancer.
 */
export function applyMiddleware(...middlewares) {
  void middlewares
  throw new Error('Not implemented')
}

/**
 * Redux Thunk: if an action is a function, call it with `(dispatch, getState)`
 * and return its result; otherwise pass it along with `next(action)`.
 *
 * @param {{ getState: () => any, dispatch: (action: any) => any }} api
 * @returns {(next: (action: any) => any) => (action: any) => any}
 */
export function thunk(api) {
  void api
  throw new Error('Not implemented')
}

/**
 * Turn an object whose values are reducers into a single reducer over the
 * combined state tree. Must preserve state identity when no slice changed and
 * throw if any slice reducer returns `undefined`.
 *
 * @param {Record<string, (state: any, action: any) => any>} reducers - Slice reducers.
 * @returns {(state: any, action: any) => any}
 */
export function combineReducers(reducers) {
  void reducers
  throw new Error('Not implemented')
}
