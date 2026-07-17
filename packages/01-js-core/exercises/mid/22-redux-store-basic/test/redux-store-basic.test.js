import { describe, expect, it, vi } from 'vitest'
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

/** A todos reducer that appends strings. */
function todos(state = [], action) {
  switch (action.type) {
    case 'ADD_TODO':
      return [...state, action.text]
    default:
      return state
  }
}

describe('createStore — normal cases', () => {
  it('exposes getState, dispatch, subscribe, replaceReducer', () => {
    const store = createStore(counter)
    expect(typeof store.getState).toBe('function')
    expect(typeof store.dispatch).toBe('function')
    expect(typeof store.subscribe).toBe('function')
    expect(typeof store.replaceReducer).toBe('function')
  })

  it('initializes state from the reducer default via the init action', () => {
    const store = createStore(counter)
    expect(store.getState()).toBe(0)
  })

  it('updates state through dispatch and returns the action', () => {
    const store = createStore(counter)
    const action = store.dispatch({ type: 'INCREMENT' })
    expect(action).toEqual({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1)
    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'DECREMENT' })
    expect(store.getState()).toBe(1)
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

    const rootReducer = combineReducers({ counter, todos })
    store.replaceReducer(rootReducer)
    // The old numeric state is passed to the new combined reducer; todos gets
    // its default via the re-init, counter reads the number's non-slice value.
    expect(store.getState()).toHaveProperty('todos', [])
  })

  it('combineReducers routes each slice to its own reducer', () => {
    const store = createStore(combineReducers({ counter, todos }))
    expect(store.getState()).toEqual({ counter: 0, todos: [] })

    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'ADD_TODO', text: 'ship it' })
    expect(store.getState()).toEqual({ counter: 1, todos: ['ship it'] })
  })

  it('runs a counter + todos store end-to-end', () => {
    const store = createStore(combineReducers({ counter, todos }))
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

describe('createStore — edge cases', () => {
  it('throws a TypeError when dispatching a non-object', () => {
    const store = createStore(counter)
    expect(() => store.dispatch('INCREMENT')).toThrow(TypeError)
    expect(() => store.dispatch(null)).toThrow(TypeError)
    expect(() => store.dispatch(() => {})).toThrow(TypeError)
    expect(() => store.dispatch([1, 2])).toThrow(TypeError)
  })

  it('throws a TypeError when the action has no string type', () => {
    const store = createStore(counter)
    expect(() => store.dispatch({})).toThrow(TypeError)
    expect(() => store.dispatch({ type: 42 })).toThrow(TypeError)
    expect(() => store.dispatch({ type: Symbol('x') })).toThrow(TypeError)
  })

  it('throws if a reducer dispatches while it is executing', () => {
    let store
    const reducer = (state = 0, action) => {
      if (action.type === 'NESTED') store.dispatch({ type: 'INCREMENT' })
      return action.type === 'INCREMENT' ? state + 1 : state
    }
    store = createStore(reducer)
    expect(() => store.dispatch({ type: 'NESTED' })).toThrow(
      /may not dispatch/i,
    )
  })

  it('throws if getState is called while dispatching', () => {
    let store
    const reducer = (state = 0, action) => {
      if (action.type === 'PEEK') store.getState()
      return state
    }
    store = createStore(reducer)
    expect(() => store.dispatch({ type: 'PEEK' })).toThrow(/getState/i)
  })

  it('combineReducers throws when a slice reducer returns undefined', () => {
    const bad = () => undefined
    // Thrown during the store's init dispatch.
    expect(() => createStore(combineReducers({ bad }))).toThrow(/undefined/i)
  })

  it('preserves state identity when no slice changed', () => {
    const store = createStore(combineReducers({ counter, todos }))
    const before = store.getState()
    store.dispatch({ type: 'UNKNOWN_ACTION' })
    expect(store.getState()).toBe(before) // same reference

    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).not.toBe(before) // new object when a slice changed
  })

  it('preloadedState overrides reducer defaults', () => {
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

  it('subscribing during a dispatch takes effect on the next dispatch only', () => {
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

  it('unsubscribing during a dispatch still notifies that listener for the current snapshot', () => {
    const store = createStore(counter)
    const b = vi.fn()
    let unsubB
    const a = vi.fn(() => {
      if (unsubB) unsubB() // remove b mid-dispatch
    })
    store.subscribe(a)
    unsubB = store.subscribe(b)

    store.dispatch({ type: 'INCREMENT' })
    // b was in the snapshot when this dispatch started → still called once.
    expect(b).toHaveBeenCalledTimes(1)

    store.dispatch({ type: 'INCREMENT' })
    expect(b).toHaveBeenCalledTimes(1) // gone from the next dispatch
  })
})
