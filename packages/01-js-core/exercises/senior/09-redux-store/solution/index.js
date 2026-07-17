/**
 * A from-scratch Redux: `createStore` with enhancer support, plus `compose`,
 * `applyMiddleware`, `combineReducers`, and a `thunk` middleware.
 * No `redux` dependency. See README.md for the full contract.
 */

// A private init action, unguessable so a user reducer can't intercept it.
const INIT = `@@interview/INIT${Math.random().toString(36).slice(2)}`

/** True for objects created by `{}` / `new Object()` — not arrays, class instances, null. */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/**
 * Compose single-argument functions right-to-left: `compose(f, g, h)(x)` is
 * `f(g(h(x)))`. `compose()` is the identity; `compose(f)` is `f`.
 * @param {...Function} fns
 * @returns {Function}
 */
export function compose(...fns) {
  if (fns.length === 0) return (arg) => arg
  if (fns.length === 1) return fns[0]
  return fns.reduce(
    (a, b) =>
      (...args) =>
        a(b(...args)),
  )
}

/**
 * Create a store. If `preloadedState` is a function and `enhancer` is omitted,
 * `preloadedState` is treated as the enhancer (Redux's overload). When an
 * enhancer is present the store is built via `enhancer(createStore)(reducer,
 * preloadedState)`.
 * @param {(state: any, action: any) => any} reducer
 * @param {any} [preloadedState]
 * @param {Function} [enhancer]
 */
export function createStore(reducer, preloadedState, enhancer) {
  if (typeof reducer !== 'function') {
    throw new TypeError('Expected the reducer to be a function.')
  }

  // Overload: createStore(reducer, enhancer).
  if (typeof preloadedState === 'function' && enhancer === undefined) {
    enhancer = preloadedState
    preloadedState = undefined
  }

  if (enhancer !== undefined) {
    if (typeof enhancer !== 'function') {
      throw new TypeError('Expected the enhancer to be a function.')
    }
    return enhancer(createStore)(reducer, preloadedState)
  }

  let currentReducer = reducer
  let currentState = preloadedState
  let isDispatching = false

  // Copy-on-write listener lists: `dispatch` iterates a snapshot, so
  // subscribe/unsubscribe during a notify take effect on the next dispatch.
  let currentListeners = new Map()
  let nextListeners = currentListeners
  let nextListenerId = 0

  function ensureCanMutateNextListeners() {
    if (nextListeners === currentListeners) {
      nextListeners = new Map(currentListeners)
    }
  }

  function getState() {
    if (isDispatching) {
      throw new Error(
        'You may not call store.getState() while the reducer is executing.',
      )
    }
    return currentState
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('Expected the listener to be a function.')
    }
    let isSubscribed = true
    const id = nextListenerId++
    ensureCanMutateNextListeners()
    nextListeners.set(id, listener)

    return function unsubscribe() {
      if (!isSubscribed) return // idempotent
      isSubscribed = false
      ensureCanMutateNextListeners()
      nextListeners.delete(id)
    }
  }

  function dispatch(action) {
    if (!isPlainObject(action)) {
      throw new TypeError('Actions must be plain objects.')
    }
    if (typeof action.type !== 'string') {
      throw new TypeError('Action "type" property must be a string.')
    }
    if (isDispatching) {
      throw new Error('Reducers may not dispatch actions.')
    }

    try {
      isDispatching = true
      currentState = currentReducer(currentState, action)
    } finally {
      isDispatching = false
    }

    const listeners = (currentListeners = nextListeners)
    for (const listener of listeners.values()) {
      listener()
    }
    return action
  }

  function replaceReducer(next) {
    if (typeof next !== 'function') {
      throw new TypeError('Expected the nextReducer to be a function.')
    }
    currentReducer = next
    dispatch({ type: INIT })
  }

  dispatch({ type: INIT })

  return { getState, dispatch, subscribe, replaceReducer }
}

/**
 * A store enhancer that wraps `dispatch` in a chain of middlewares. Each
 * middleware has the signature `({ getState, dispatch }) => next => action`.
 * The `dispatch` handed to middlewares routes through the FULL chain, so a
 * middleware may re-dispatch and re-enter the pipeline. Calling that `dispatch`
 * during construction (before the chain is assembled) throws.
 * @param {...Function} middlewares
 * @returns {Function}
 */
export function applyMiddleware(...middlewares) {
  return (createStore) =>
    (reducer, preloadedState) => {
      const store = createStore(reducer, preloadedState)
      let dispatch = () => {
        throw new Error(
          'Dispatching while constructing your middleware is not allowed. ' +
            'Other middleware would not be applied to this dispatch.',
        )
      }

      const middlewareAPI = {
        getState: store.getState,
        dispatch: (action, ...args) => dispatch(action, ...args),
      }
      const chain = middlewares.map((middleware) => middleware(middlewareAPI))
      dispatch = compose(...chain)(store.dispatch)

      return { ...store, dispatch }
    }
}

/**
 * Redux Thunk: if an action is a function, call it with `(dispatch, getState)`
 * and return its result; otherwise pass it along with `next(action)`.
 */
export const thunk =
  ({ dispatch, getState }) =>
  (next) =>
  (action) => {
    if (typeof action === 'function') {
      return action(dispatch, getState)
    }
    return next(action)
  }

/**
 * Turn an object whose values are reducers into a single reducer over the
 * combined state tree. Preserves state identity when no slice changed.
 * @param {Record<string, (state: any, action: any) => any>} reducers
 * @returns {(state: any, action: any) => any}
 */
export function combineReducers(reducers) {
  const keys = Object.keys(reducers)
  for (const key of keys) {
    if (typeof reducers[key] !== 'function') {
      throw new TypeError(`Reducer for key "${key}" must be a function.`)
    }
  }

  return function combination(state = {}, action) {
    const nextState = {}
    let hasChanged = false

    for (const key of keys) {
      const reducer = reducers[key]
      const previousStateForKey = state[key]
      const nextStateForKey = reducer(previousStateForKey, action)
      if (nextStateForKey === undefined) {
        throw new Error(
          `Reducer for key "${key}" returned undefined. To ignore an action, ` +
            'return the previous state. To set a default, return an explicit ' +
            'value instead of undefined.',
        )
      }
      nextState[key] = nextStateForKey
      hasChanged = hasChanged || nextStateForKey !== previousStateForKey
    }

    hasChanged = hasChanged || keys.length !== Object.keys(state).length
    return hasChanged ? nextState : state
  }
}
