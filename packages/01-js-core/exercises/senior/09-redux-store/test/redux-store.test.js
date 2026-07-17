import { describe, expect, it, vi } from 'vitest'
import {
  applyMiddleware,
  combineReducers,
  compose,
  createStore,
  thunk,
} from '../src/index.js'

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

function todos(state = [], action) {
  return action.type === 'ADD_TODO' ? [...state, action.text] : state
}

describe('createStore core — normal cases', () => {
  it('exposes the store surface and initializes default state', () => {
    const store = createStore(counter)
    expect(store.getState()).toBe(0)
    expect(typeof store.dispatch).toBe('function')
    expect(typeof store.subscribe).toBe('function')
    expect(typeof store.replaceReducer).toBe('function')
  })

  it('dispatch updates state, returns the action, notifies subscribers', () => {
    const store = createStore(counter)
    const listener = vi.fn()
    const off = store.subscribe(listener)
    const action = store.dispatch({ type: 'INCREMENT' })
    expect(action).toEqual({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1)
    expect(listener).toHaveBeenCalledTimes(1)
    off()
    store.dispatch({ type: 'INCREMENT' })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('replaceReducer swaps the reducer and re-inits new slices', () => {
    const store = createStore(counter)
    store.dispatch({ type: 'INCREMENT' })
    store.replaceReducer(combineReducers({ counter, todos }))
    expect(store.getState()).toHaveProperty('todos', [])
  })

  it('combineReducers routes slices and runs end-to-end', () => {
    const store = createStore(combineReducers({ counter, todos }))
    expect(store.getState()).toEqual({ counter: 0, todos: [] })
    store.dispatch({ type: 'INCREMENT' })
    store.dispatch({ type: 'ADD_TODO', text: 'x' })
    expect(store.getState()).toEqual({ counter: 1, todos: ['x'] })
  })
})

describe('compose — normal cases', () => {
  it('composes right-to-left', () => {
    const inc = (n) => n + 1
    const double = (n) => n * 2
    const negate = (n) => -n
    expect(compose(inc, double, negate)(3)).toBe(inc(double(negate(3)))) // -5
    expect(compose(inc, double, negate)(3)).toBe(-5)
  })

  it('passes multiple arguments to the right-most function', () => {
    const add = (a, b) => a + b
    const stringify = (n) => `= ${n}`
    expect(compose(stringify, add)(2, 3)).toBe('= 5')
  })
})

describe('compose — edge cases', () => {
  it('compose() is the identity function', () => {
    const id = compose()
    expect(id(42)).toBe(42)
    const obj = {}
    expect(id(obj)).toBe(obj)
  })

  it('compose(f) returns f itself', () => {
    const f = (x) => x * 2
    expect(compose(f)).toBe(f)
  })

  it('composes N functions', () => {
    const fns = [1, 2, 3, 4].map((k) => (n) => n + k)
    expect(compose(...fns)(0)).toBe(10)
  })
})

describe('applyMiddleware & thunk — normal cases', () => {
  it('applies a thunk middleware, dispatching functions synchronously', () => {
    const store = createStore(counter, applyMiddleware(thunk))
    store.dispatch((dispatch) => {
      dispatch({ type: 'INCREMENT' })
      dispatch({ type: 'INCREMENT' })
    })
    expect(store.getState()).toBe(2)
  })

  it('thunk receives getState', () => {
    const store = createStore(counter, applyMiddleware(thunk))
    store.dispatch({ type: 'INCREMENT' })
    let seen
    store.dispatch((_dispatch, getState) => {
      seen = getState()
    })
    expect(seen).toBe(1)
  })

  it('passes plain actions through thunk to the reducer', () => {
    const store = createStore(counter, applyMiddleware(thunk))
    const returned = store.dispatch({ type: 'INCREMENT' })
    expect(returned).toEqual({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1)
  })

  it('nests middlewares in onion order around next()', () => {
    const trace = []
    const outer = () => (next) => (action) => {
      trace.push('outer-before')
      const r = next(action)
      trace.push('outer-after')
      return r
    }
    const inner = () => (next) => (action) => {
      trace.push('inner-before')
      const r = next(action)
      trace.push('inner-after')
      return r
    }
    const store = createStore(counter, applyMiddleware(outer, inner))
    store.dispatch({ type: 'INCREMENT' })
    expect(trace).toEqual([
      'outer-before',
      'inner-before',
      'inner-after',
      'outer-after',
    ])
    expect(store.getState()).toBe(1)
  })

  it('a middleware reads state via getState before and after next()', () => {
    const snapshots = []
    const logger = ({ getState }) => (next) => (action) => {
      snapshots.push(getState())
      const result = next(action)
      snapshots.push(getState())
      return result
    }
    const store = createStore(counter, applyMiddleware(logger))
    store.dispatch({ type: 'INCREMENT' })
    expect(snapshots).toEqual([0, 1])
  })

  it("a middleware's dispatch re-enters the full chain", () => {
    const seenTypes = []
    const recorder = () => (next) => (action) => {
      seenTypes.push(action.type)
      return next(action)
    }
    const store = createStore(counter, applyMiddleware(recorder, thunk))
    // The thunk dispatches INCREMENT, which must pass through `recorder` again.
    store.dispatch((dispatch) => dispatch({ type: 'INCREMENT' }))
    expect(seenTypes).toContain('INCREMENT')
    expect(store.getState()).toBe(1)
  })
})

describe('applyMiddleware & thunk — edge cases', () => {
  it('treats a function passed as the second arg as the enhancer (overload)', () => {
    const store = createStore(counter, applyMiddleware(thunk))
    expect(store.getState()).toBe(0)
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1)
  })

  it('accepts preloadedState + enhancer as the third arg', () => {
    const store = createStore(counter, 5, applyMiddleware(thunk))
    expect(store.getState()).toBe(5)
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).toBe(6)
  })

  it('throws when a middleware dispatches during construction', () => {
    const eager = ({ dispatch }) => {
      dispatch({ type: 'TOO_EARLY' })
      return (next) => (action) => next(action)
    }
    expect(() => createStore(counter, applyMiddleware(eager))).toThrow(
      /construct/i,
    )
  })

  it('lets a middleware short-circuit by not calling next()', () => {
    const blocker = () => (next) => (action) => {
      if (action.type === 'BLOCK') return 'blocked'
      return next(action)
    }
    const store = createStore(counter, applyMiddleware(blocker))
    expect(store.dispatch({ type: 'BLOCK' })).toBe('blocked')
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).toBe(1) // BLOCK never reached the reducer
  })
})

describe('createStore core — edge cases', () => {
  it('throws a TypeError for non-object actions or a non-string type', () => {
    const store = createStore(counter)
    expect(() => store.dispatch('INCREMENT')).toThrow(TypeError)
    expect(() => store.dispatch(null)).toThrow(TypeError)
    expect(() => store.dispatch({})).toThrow(TypeError)
    expect(() => store.dispatch({ type: 1 })).toThrow(TypeError)
  })

  it('throws if a reducer dispatches while executing', () => {
    let store
    const reducer = (state = 0, action) => {
      if (action.type === 'NESTED') store.dispatch({ type: 'INCREMENT' })
      return state
    }
    store = createStore(reducer)
    expect(() => store.dispatch({ type: 'NESTED' })).toThrow(/may not dispatch/i)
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
    expect(() => createStore(combineReducers({ bad }))).toThrow(/undefined/i)
  })

  it('combineReducers preserves state identity when nothing changed', () => {
    const store = createStore(combineReducers({ counter, todos }))
    const before = store.getState()
    store.dispatch({ type: 'NOOP' })
    expect(store.getState()).toBe(before)
    store.dispatch({ type: 'INCREMENT' })
    expect(store.getState()).not.toBe(before)
  })

  it('preloadedState overrides defaults and strips unknown keys', () => {
    const store = createStore(combineReducers({ counter }), {
      counter: 7,
      legacy: 'x',
    })
    expect(store.getState()).toEqual({ counter: 7 })
  })

  it('unsubscribe is idempotent and subscription changes apply next dispatch', () => {
    const store = createStore(counter)
    const late = vi.fn()
    const outer = vi.fn(() => store.subscribe(late))
    const off = store.subscribe(outer)

    store.dispatch({ type: 'INCREMENT' })
    expect(late).toHaveBeenCalledTimes(0) // not in this dispatch's snapshot
    store.dispatch({ type: 'INCREMENT' })
    expect(late).toHaveBeenCalledTimes(1)

    off()
    expect(() => {
      off()
      off()
    }).not.toThrow()
  })
})
