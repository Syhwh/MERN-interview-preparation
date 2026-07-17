// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A from-scratch Redux-style store. No `redux` dependency.
 *
 * See README.md for the full contract.
 */

/**
 * Create a store holding the state tree produced by `reducer`.
 *
 * The returned store exposes `getState`, `dispatch`, `subscribe`, and
 * `replaceReducer`. On creation the store dispatches a private init action so
 * every reducer produces its default state.
 *
 * @param {(state: any, action: any) => any} reducer - Root reducer.
 * @param {any} [preloadedState] - Optional initial state (overrides reducer defaults).
 * @returns {{
 *   getState: () => any,
 *   dispatch: (action: any) => any,
 *   subscribe: (listener: () => void) => () => void,
 *   replaceReducer: (next: (state: any, action: any) => any) => void,
 * }}
 */
export function createStore(reducer, preloadedState) {
  void reducer
  void preloadedState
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
