import { describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { combineReducers, createStore } from '../src/index.js'

/** A tiny counter reducer used across several tests. */
function counter(state = 0, action) {
  switch (action.type) {
    case 'INCREMENT':
      return state + 1
    case 'DECREMENT':
      return state - 1
    default:
      return state
  }
}

/** A todos reducer that appends strings immutably. */
function todos(state = [], action) {
  switch (action.type) {
    case 'ADD_TODO':
      return [...state, action.text]
    default:
      return state
  }
}

// ---------------------------------------------------------------------------
// Layer 1 — Correctness: the store folds actions into state and notifies views.
// ---------------------------------------------------------------------------
describe('createStore — correctness', () => {
  it('exposes getState, dispatch, subscribe, replaceReducer', () => {
    const store = createStore(counter)
    expect(typeof store.getState).toBe('function')
    expect(typeof store.dispatch).toBe('function')
    expect(typeof store.subscribe).toBe('function')
    expect(typeof store.replaceReducer).toBe('function')
  })

  it('initializes state from the reducer default via the init action', () => {
    expect(createStore(counter).getState()).toBe(0)
    expect(createStore(todos).getState()).toEqual([])
  })

  it('updates state through several dispatches', () => {
    const store = createStore(counter)
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1)
    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).toBe(3)
    store.dispatch({ type: 'DECREMENT' })
    expect(store.getState()).toBe(2)
  })

  it('dispatch returns the exact action object it was given', () => {
    const store = createStore(counter)
    const action = { type: 'INCREMENT' }
    expect(store.dispatch(action)).toBe(action) // same reference (enables middleware chaining)
  })

  it('notifies subscribers on every dispatch and stops after unsubscribe', () => {
    const store = createStore(counter)
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)

    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'INCREMENT' })
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
    store.dispatch({ type: 'INCREMENT' })
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('notifies listeners AFTER state is updated (they observe the new state)', () => {
    const store = createStore(counter)
    const seen = []
    store.subscribe(() => seen.push(store.getState()))
    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'INCREMENT' })
    expect(seen).toEqual([1, 2]) // never [0, 1] — the reducer runs before the notify
  })

  it('supports multiple independent subscribers', () => {
    const store = createStore(counter)
    const a = vi.fn()
    const b = vi.fn()
    store.subscribe(a)
    const unsubB = store.subscribe(b)
    store.dispatch({ type: 'INCREMENT' })
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
    unsubB()
    store.dispatch({ type: 'INCREMENT' })
    expect(a).toHaveBeenCalledTimes(2)
    expect(b).toHaveBeenCalledTimes(1)
  })

  it('replaceReducer swaps the reducer and re-inits new slices', () => {
    const store = createStore(counter)
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1)

    store.replaceReducer(combineReducers({ counter, todos }))
    // The re-init gives brand-new slices their defaults.
    expect(store.getState()).toHaveProperty('todos', [])
  })

  it('runs a counter + todos store end-to-end', () => {
    const store = createStore(combineReducers({ counter, todos }))
    expect(store.getState()).toEqual({ counter: 0, todos: [] })
    const seen = []
    store.subscribe(() => seen.push(store.getState()))

    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'ADD_TODO', text: 'a' })
    store.dispatch({ type: 'ADD_TODO', text: 'b' })
    store.dispatch({ type: 'DECREMENT' })

    expect(store.getState()).toEqual({ counter: 0, todos: ['a', 'b'] })
    expect(seen).toHaveLength(4)
  })
})

// ---------------------------------------------------------------------------
// Layer 2/3 — Dispatch validation & the re-entrancy guards that make the
// store predictable (a reducer sees a frozen world).
// ---------------------------------------------------------------------------
describe('dispatch — validation & guards', () => {
  it('throws a TypeError when dispatching a non-plain-object', () => {
    const store = createStore(counter)
    expect(() => store.dispatch('INCREMENT')).toThrow(TypeError)
    expect(() => store.dispatch(null)).toThrow(TypeError)
    expect(() => store.dispatch(() => {})).toThrow(TypeError)
    expect(() => store.dispatch([1, 2])).toThrow(TypeError)
  })

  it('throws a TypeError when the action has a missing/non-string type', () => {
    const store = createStore(counter)
    expect(() => store.dispatch({})).toThrow(TypeError)
    expect(() => store.dispatch({ type: 42 })).toThrow(TypeError)
    expect(() => store.dispatch({ type: Symbol('x') })).toThrow(TypeError)
  })

  it('accepts any string type, including the empty string', () => {
    const store = createStore(counter)
    // '' is a string, so it is a valid (if unhandled) action — not a TypeError.
    expect(() => store.dispatch({ type: '' })).not.toThrow()
    expect(store.getState()).toBe(0)
  })

  it('throws if a reducer dispatches while it is executing (re-entrancy guard)', () => {
    let store
    const reducer = (state = 0, action) => {
      if (action.type === 'NESTED') store.dispatch({ type: 'INCREMENT' })
      return action.type === 'INCREMENT' ? state + 1 : state
    }
    store = createStore(reducer)
    expect(() => store.dispatch({ type: 'NESTED' })).toThrow(/may not dispatch/i)
  })

  it('throws if getState is called while the reducer is executing', () => {
    let store
    const reducer = (state = 0, action) => {
      if (action.type === 'PEEK') store.getState()
      return state
    }
    store = createStore(reducer)
    expect(() => store.dispatch({ type: 'PEEK' })).toThrow(/getState/i)
  })
})

// ---------------------------------------------------------------------------
// Layer 7 — Subscriber snapshot semantics: subscribe/unsubscribe mid-notify
// take effect on the NEXT dispatch and can't corrupt the in-progress loop.
// ---------------------------------------------------------------------------
describe('subscribe — snapshot semantics', () => {
  it('unsubscribe is idempotent', () => {
    const store = createStore(counter)
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    unsubscribe()
    expect(() => {
      unsubscribe()
      unsubscribe()
    }).not.toThrow()
    store.dispatch({ type: 'INCREMENT' })
    expect(listener).not.toHaveBeenCalled()
  })

  it('subscribing during a dispatch takes effect on the NEXT dispatch only', () => {
    const store = createStore(counter)
    const late = vi.fn()
    const outer = vi.fn(() => {
      store.subscribe(late)
    })
    store.subscribe(outer)

    store.dispatch({ type: 'INCREMENT' })
    expect(outer).toHaveBeenCalledTimes(1)
    expect(late).toHaveBeenCalledTimes(0) // not part of this dispatch's snapshot

    store.dispatch({ type: 'INCREMENT' })
    expect(late).toHaveBeenCalledTimes(1)
  })

  it('unsubscribing mid-dispatch still notifies that listener for the current snapshot', () => {
    const store = createStore(counter)
    const b = vi.fn()
    let unsubB
    const a = vi.fn(() => {
      if (unsubB) unsubB() // remove b mid-notify
    })
    store.subscribe(a)
    unsubB = store.subscribe(b)

    store.dispatch({ type: 'INCREMENT' })
    expect(b).toHaveBeenCalledTimes(1) // b was in the snapshot when this dispatch began

    store.dispatch({ type: 'INCREMENT' })
    expect(b).toHaveBeenCalledTimes(1) // gone from the next dispatch
  })
})

// ---------------------------------------------------------------------------
// Layer 1/7 — combineReducers: routing, the undefined-slice guard, and the
// reference-identity bail-out that powers connect/useSelector.
// ---------------------------------------------------------------------------
describe('combineReducers', () => {
  it('routes each slice to its own reducer', () => {
    const store = createStore(combineReducers({ counter, todos }))
    expect(store.getState()).toEqual({ counter: 0, todos: [] })

    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'ADD_TODO', text: 'ship it' })
    expect(store.getState()).toEqual({ counter: 1, todos: ['ship it'] })
  })

  it('throws when a slice reducer returns undefined (even during init)', () => {
    const bad = () => undefined
    expect(() => createStore(combineReducers({ bad }))).toThrow(/undefined/i)
  })

  it('preserves state identity when nothing changed, new object when a slice changed', () => {
    const store = createStore(combineReducers({ counter, todos }))
    const before = store.getState()

    store.dispatch({ type: 'UNKNOWN_ACTION' })
    expect(store.getState()).toBe(before) // === same reference, the cheap bail-out

    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).not.toBe(before) // new object because a slice changed
  })

  it('lets preloadedState override reducer defaults', () => {
    const store = createStore(combineReducers({ counter, todos }), {
      counter: 10,
      todos: ['seed'],
    })
    expect(store.getState()).toEqual({ counter: 10, todos: ['seed'] })
  })

  it('strips state keys that no reducer owns', () => {
    const store = createStore(combineReducers({ counter }), {
      counter: 5,
      legacy: 'drop me',
    })
    expect(store.getState()).toEqual({ counter: 5 })
    expect(store.getState()).not.toHaveProperty('legacy')
  })
})

// ---------------------------------------------------------------------------
// Layer 3 — Boundary guards: non-function inputs are rejected with a TypeError.
// ---------------------------------------------------------------------------
describe('boundary validation', () => {
  it('createStore requires a function reducer', () => {
    expect(() => createStore('nope')).toThrow(TypeError)
    expect(() => createStore(null)).toThrow(TypeError)
  })

  it('replaceReducer requires a function', () => {
    const store = createStore(counter)
    expect(() => store.replaceReducer('nope')).toThrow(TypeError)
  })

  it('subscribe requires a function listener', () => {
    const store = createStore(counter)
    expect(() => store.subscribe(42)).toThrow(TypeError)
  })

  it('combineReducers requires every slice to be a function', () => {
    expect(() => combineReducers({ counter, bad: 1 })).toThrow(TypeError)
  })
})

// ---------------------------------------------------------------------------
// Layer 4 — Purity: reducers never mutate prior state, so a frozen tree is safe.
// ---------------------------------------------------------------------------
describe('purity', () => {
  it('does not mutate a frozen preloadedState', () => {
    const preloaded = deepFreeze({ counter: 0, todos: [] })
    const store = createStore(combineReducers({ counter, todos }), preloaded)

    expect(() => store.dispatch({ type: 'ADD_TODO', text: 'x' })).not.toThrow()
    expect(() => store.dispatch({ type: 'INCREMENT' })).not.toThrow()
    expect(store.getState()).toEqual({ counter: 1, todos: ['x'] })
    // The original frozen tree is untouched.
    expect(preloaded).toEqual({ counter: 0, todos: [] })
  })
})
