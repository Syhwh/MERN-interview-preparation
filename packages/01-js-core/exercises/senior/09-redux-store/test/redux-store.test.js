import { describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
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

// ---------------------------------------------------------------------------
// compose
// ---------------------------------------------------------------------------

describe('compose', () => {
  describe('correctness', () => {
    it('composes right-to-left: compose(f, g, h)(x) === f(g(h(x)))', () => {
      const inc = (n) => n + 1
      const double = (n) => n * 2
      const negate = (n) => -n
      expect(compose(inc, double, negate)(3)).toBe(inc(double(negate(3))))
      expect(compose(inc, double, negate)(3)).toBe(-5)
    })

    it('composes N functions', () => {
      const fns = [1, 2, 3, 4].map((k) => (n) => n + k)
      expect(compose(...fns)(0)).toBe(10)
    })

    it('passes multiple arguments to the right-most function', () => {
      const add = (a, b) => a + b
      const stringify = (n) => `= ${n}`
      expect(compose(stringify, add)(2, 3)).toBe('= 5')
    })
  })

  describe('defined behavior for edge arities', () => {
    it('compose() is the identity function', () => {
      const id = compose()
      expect(id(42)).toBe(42)
      const obj = {}
      expect(id(obj)).toBe(obj)
    })

    it('compose(f) returns f itself (same reference)', () => {
      const f = (x) => x * 2
      expect(compose(f)).toBe(f)
    })
  })

  describe('anti-pattern trap — direction', () => {
    it('is right-to-left, not left-to-right (asymmetric fns expose the order)', () => {
      const push = (s) => `${s}A`
      const wrap = (s) => `[${s}]`
      // right-to-left: push runs first ("xA"), then wrap ("[xA]")
      expect(compose(wrap, push)('x')).toBe('[xA]')
      // a left-to-right impl would produce "[x]A"
      expect(compose(wrap, push)('x')).not.toBe('[x]A')
    })
  })

  describe('determinism', () => {
    it('is deterministic across repeated calls', () => {
      const inc = (n) => n + 1
      const double = (n) => n * 2
      expectDeterministic(compose(inc, double), 5)
    })
  })
})

// ---------------------------------------------------------------------------
// createStore — core
// ---------------------------------------------------------------------------

describe('createStore — core surface', () => {
  describe('correctness', () => {
    it('exposes the store surface and initializes default state', () => {
      const store = createStore(counter)
      expect(store.getState()).toBe(0)
      expect(typeof store.dispatch).toBe('function')
      expect(typeof store.subscribe).toBe('function')
      expect(typeof store.replaceReducer).toBe('function')
    })

    it('dispatch updates state, returns the action, and notifies subscribers', () => {
      const store = createStore(counter)
      const listener = vi.fn()
      const off = store.subscribe(listener)
      const action = store.dispatch({ type: 'INCREMENT' })
      expect(action).toEqual({ type: 'INCREMENT' })
      expect(store.getState()).toBe(1)
      expect(listener).toHaveBeenCalledTimes(1)
      off()
      store.dispatch({ type: 'INCREMENT' })
      expect(listener).toHaveBeenCalledTimes(1) // unsubscribed
    })

    it('accepts a preloadedState', () => {
      const store = createStore(counter, 5)
      expect(store.getState()).toBe(5)
      store.dispatch({ type: 'DECREMENT' })
      expect(store.getState()).toBe(4)
    })

    it('replaceReducer swaps the reducer and re-inits new slices', () => {
      const store = createStore(counter)
      store.dispatch({ type: 'INCREMENT' })
      store.replaceReducer(combineReducers({ counter, todos }))
      expect(store.getState()).toHaveProperty('todos', [])
    })
  })

  describe('input validation', () => {
    it('throws TypeError for non-object actions or a non-string type', () => {
      const store = createStore(counter)
      expect(() => store.dispatch('INCREMENT')).toThrow(TypeError)
      expect(() => store.dispatch(null)).toThrow(TypeError)
      expect(() => store.dispatch({})).toThrow(TypeError)
      expect(() => store.dispatch({ type: 1 })).toThrow(TypeError)
    })

    it('throws TypeError when the reducer is not a function', () => {
      expect(() => createStore('nope')).toThrow(TypeError)
    })

    it('throws TypeError when the enhancer is not a function', () => {
      expect(() => createStore(counter, undefined, 'nope')).toThrow(TypeError)
    })

    it('throws TypeError when subscribe is given a non-function', () => {
      const store = createStore(counter)
      expect(() => store.subscribe('nope')).toThrow(TypeError)
    })
  })

  describe('re-entrancy guards', () => {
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

    it('recovers after a throwing reducer (isDispatching is reset in finally)', () => {
      const store = createStore((state = 0, action) => {
        if (action.type === 'BOOM') throw new Error('reducer boom')
        return action.type === 'INCREMENT' ? state + 1 : state
      })
      expect(() => store.dispatch({ type: 'BOOM' })).toThrow('reducer boom')
      // if the guard leaked, this dispatch would wrongly throw "may not dispatch"
      expect(() => store.dispatch({ type: 'INCREMENT' })).not.toThrow()
      expect(store.getState()).toBe(1)
    })
  })

  describe('subscriber snapshot semantics', () => {
    it('subscription changes during a notify apply on the NEXT dispatch (snapshot)', () => {
      const store = createStore(counter)
      const late = vi.fn()
      const outer = vi.fn(() => store.subscribe(late))
      store.subscribe(outer)

      store.dispatch({ type: 'INCREMENT' })
      expect(late).toHaveBeenCalledTimes(0) // not in this dispatch's snapshot
      store.dispatch({ type: 'INCREMENT' })
      expect(late).toHaveBeenCalledTimes(1)
    })

    it('a subscriber that unsubscribes itself during notify does not skip its peers', () => {
      const store = createStore(counter)
      const calls = []
      const offA = store.subscribe(() => {
        calls.push('a')
        offA() // remove self mid-notify
      })
      const b = vi.fn(() => calls.push('b'))
      store.subscribe(b)

      store.dispatch({ type: 'INCREMENT' }) // snapshot includes a and b
      expect(calls).toEqual(['a', 'b'])
      store.dispatch({ type: 'INCREMENT' }) // a is gone now
      expect(b).toHaveBeenCalledTimes(2)
      expect(calls).toEqual(['a', 'b', 'b'])
    })

    it('unsubscribe is idempotent', () => {
      const store = createStore(counter)
      const off = store.subscribe(vi.fn())
      off()
      expect(() => {
        off()
        off()
      }).not.toThrow()
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate the dispatched action (frozen action still dispatches)', () => {
      const store = createStore(counter)
      const action = deepFreeze({ type: 'INCREMENT' })
      expect(() => store.dispatch(action)).not.toThrow()
      expect(store.getState()).toBe(1)
    })

    it('the same action sequence yields the same final state (deterministic)', () => {
      const run = () => {
        const store = createStore(counter)
        store.dispatch({ type: 'INCREMENT' })
        store.dispatch({ type: 'INCREMENT' })
        store.dispatch({ type: 'DECREMENT' })
        return store.getState()
      }
      expectDeterministic(run)
    })
  })
})

// ---------------------------------------------------------------------------
// combineReducers
// ---------------------------------------------------------------------------

describe('combineReducers', () => {
  describe('correctness', () => {
    it('routes slices and runs end-to-end', () => {
      const store = createStore(combineReducers({ counter, todos }))
      expect(store.getState()).toEqual({ counter: 0, todos: [] })
      store.dispatch({ type: 'INCREMENT' })
      store.dispatch({ type: 'ADD_TODO', text: 'x' })
      expect(store.getState()).toEqual({ counter: 1, todos: ['x'] })
    })

    it('preloadedState overrides defaults and strips unowned keys', () => {
      const store = createStore(combineReducers({ counter }), {
        counter: 7,
        legacy: 'x',
      })
      expect(store.getState()).toEqual({ counter: 7 })
    })
  })

  describe('input validation', () => {
    it('throws when a slice reducer returns undefined', () => {
      const bad = () => undefined
      expect(() => createStore(combineReducers({ bad }))).toThrow(/undefined/i)
    })

    it('throws TypeError when a slice value is not a function', () => {
      expect(() => combineReducers({ counter, oops: 42 })).toThrow(TypeError)
    })
  })

  describe('identity preservation (referential equality)', () => {
    it('returns the SAME state object when no slice changed', () => {
      const store = createStore(combineReducers({ counter, todos }))
      const before = store.getState()
      store.dispatch({ type: 'NOOP' })
      expect(store.getState()).toBe(before) // identity preserved
    })

    it('returns a NEW state object when a slice changed', () => {
      const store = createStore(combineReducers({ counter, todos }))
      const before = store.getState()
      store.dispatch({ type: 'INCREMENT' })
      const after = store.getState()
      expect(after).not.toBe(before)
      expect(after.todos).toBe(before.todos) // unchanged slice keeps identity
    })

    it('does not mutate a frozen preloadedState', () => {
      const preloaded = deepFreeze({ counter: 3, todos: ['seed'] })
      const store = createStore(combineReducers({ counter, todos }), preloaded)
      store.dispatch({ type: 'INCREMENT' })
      expect(preloaded).toEqual({ counter: 3, todos: ['seed'] })
      expect(store.getState()).toEqual({ counter: 4, todos: ['seed'] })
    })
  })
})

// ---------------------------------------------------------------------------
// applyMiddleware & thunk
// ---------------------------------------------------------------------------

describe('applyMiddleware & thunk', () => {
  describe('correctness', () => {
    it('applies thunk, dispatching functions synchronously', () => {
      const store = createStore(counter, applyMiddleware(thunk))
      store.dispatch((dispatch) => {
        dispatch({ type: 'INCREMENT' })
        dispatch({ type: 'INCREMENT' })
      })
      expect(store.getState()).toBe(2)
    })

    it('thunk receives getState and returns the thunk’s value', () => {
      const store = createStore(counter, applyMiddleware(thunk))
      store.dispatch({ type: 'INCREMENT' })
      const returned = store.dispatch((_dispatch, getState) => getState() * 100)
      expect(returned).toBe(100)
    })

    it('passes plain actions through thunk to the reducer', () => {
      const store = createStore(counter, applyMiddleware(thunk))
      const returned = store.dispatch({ type: 'INCREMENT' })
      expect(returned).toEqual({ type: 'INCREMENT' })
      expect(store.getState()).toBe(1)
    })

    it('supports a thunk that dispatches another thunk', () => {
      const store = createStore(counter, applyMiddleware(thunk))
      const bump = () => (dispatch) => dispatch({ type: 'INCREMENT' })
      store.dispatch((dispatch) => {
        dispatch(bump())
        dispatch(bump())
      })
      expect(store.getState()).toBe(2)
    })
  })

  describe('overloads', () => {
    it('treats a function passed as the second arg as the enhancer', () => {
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
  })

  describe('onion composition', () => {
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

    it("a middleware's dispatch re-enters the FULL chain", () => {
      const seenTypes = []
      const recorder = () => (next) => (action) => {
        seenTypes.push(action.type)
        return next(action)
      }
      const store = createStore(counter, applyMiddleware(recorder, thunk))
      // the thunk dispatches INCREMENT, which must pass through `recorder` again
      store.dispatch((dispatch) => dispatch({ type: 'INCREMENT' }))
      expect(seenTypes).toContain('INCREMENT')
      expect(store.getState()).toBe(1)
    })

    it('a middleware may transform the return value of next()', () => {
      const wrap = () => (next) => (action) => ({ wrapped: next(action) })
      const store = createStore(counter, applyMiddleware(wrap))
      expect(store.dispatch({ type: 'INCREMENT' })).toEqual({
        wrapped: { type: 'INCREMENT' },
      })
    })
  })

  describe('construction-time & short-circuit guards', () => {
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
})
