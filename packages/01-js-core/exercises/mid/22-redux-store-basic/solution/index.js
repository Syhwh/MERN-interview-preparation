/**
 * A from-scratch Redux-style store: `createStore` + `combineReducers`.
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
 * Create a store holding the state tree produced by `reducer`.
 * @param {(state: any, action: any) => any} reducer
 * @param {any} [preloadedState]
 * @returns {{
 *   getState: () => any,
 *   dispatch: (action: any) => any,
 *   subscribe: (listener: () => void) => () => void,
 *   replaceReducer: (next: (state: any, action: any) => any) => void,
 * }}
 */
export function createStore(reducer, preloadedState) {
  if (typeof reducer !== 'function') {
    throw new TypeError('Expected the reducer to be a function.')
  }

  let currentReducer = reducer
  let currentState = preloadedState
  let isDispatching = false

  // Copy-on-write listener lists (real Redux's pattern): `dispatch` iterates a
  // snapshot, so subscribe/unsubscribe during a notify take effect next dispatch.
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

    // Snapshot the listener list for this dispatch.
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
    // Re-init so any brand-new slices get their default state.
    dispatch({ type: INIT })
  }

  // Populate the tree with every reducer's default state.
  dispatch({ type: INIT })

  return { getState, dispatch, subscribe, replaceReducer }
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

    // Any extra keys on `state` that no reducer owns count as a change (strip them).
    hasChanged = hasChanged || keys.length !== Object.keys(state).length
    return hasChanged ? nextState : state
  }
}
