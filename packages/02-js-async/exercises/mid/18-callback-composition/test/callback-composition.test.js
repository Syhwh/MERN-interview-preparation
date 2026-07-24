import { describe, expect, it } from 'vitest'
import {
  applyMiddleware,
  compose,
  once,
  runSteps,
} from '../src/index.js'

describe('compose — correctness', () => {
  it('composes unary functions right-to-left: f(g(h(x)))', () => {
    const f = (x) => x + 1
    const g = (x) => x * 2
    const h = (x) => x - 3
    expect(compose([f, g, h])(10)).toBe(f(g(h(10)))) // (10-3)*2+1 = 15
  })

  it('order is right-to-left, not left-to-right (non-commutative fns)', () => {
    const wrap = (s) => `(${s})`
    const shout = (s) => `${s}!`
    // rightmost runs first: shout('hi') -> 'hi!', then wrap -> '(hi!)'
    expect(compose([wrap, shout])('hi')).toBe('(hi!)')
  })

  it('empty array yields the identity function', () => {
    const id = compose([])
    expect(id(42)).toBe(42)
    const ref = { a: 1 }
    expect(id(ref)).toBe(ref)
  })

  it('a single function behaves as that function', () => {
    expect(compose([(x) => x * 3])(4)).toBe(12)
  })

  it('mutating the input array after compose does not change behavior', () => {
    const fns = [(x) => x + 1]
    const composed = compose(fns)
    fns.push((x) => x * 1000) // must be ignored
    expect(composed(1)).toBe(2)
  })
})

describe('compose — input validation', () => {
  it('throws TypeError synchronously when fns is not an array', () => {
    expect(() => compose('nope')).toThrow(TypeError)
    expect(() => compose(null)).toThrow(TypeError)
  })

  it('throws TypeError synchronously when an element is not a function', () => {
    expect(() => compose([(x) => x, 42])).toThrow(TypeError)
  })
})

describe('runSteps — correctness', () => {
  it('runs every step in order when each calls next', () => {
    const log = []
    const ctx = {}
    runSteps(
      [
        (_ctx, next) => {
          log.push('a')
          next()
        },
        (_ctx, next) => {
          log.push('b')
          next()
        },
        (_ctx, next) => {
          log.push('c')
          next()
        },
      ],
      ctx,
    )
    expect(log).toEqual(['a', 'b', 'c'])
  })

  it('threads the SAME ctx object through every step', () => {
    const ctx = { hits: [] }
    const seen = []
    runSteps(
      [
        (c, next) => {
          seen.push(c)
          c.hits.push(1)
          next()
        },
        (c, next) => {
          seen.push(c)
          c.hits.push(2)
          next()
        },
      ],
      ctx,
    )
    expect(seen[0]).toBe(ctx)
    expect(seen[1]).toBe(ctx)
    expect(ctx.hits).toEqual([1, 2])
  })

  it('returns the ctx it was given', () => {
    const ctx = { ok: true }
    expect(runSteps([(_c, next) => next()], ctx)).toBe(ctx)
  })

  it('HALTS the chain when a step does not call next (later steps never run)', () => {
    const log = []
    runSteps(
      [
        (_c, next) => {
          log.push('first')
          next()
        },
        () => {
          log.push('gate') // does not call next -> stop
        },
        () => {
          log.push('unreached')
        },
      ],
      {},
    )
    expect(log).toEqual(['first', 'gate'])
    expect(log).not.toContain('unreached')
  })

  it('resolves an empty step list to the ctx, running nothing', () => {
    const ctx = { n: 0 }
    expect(runSteps([], ctx)).toBe(ctx)
    expect(ctx.n).toBe(0)
  })
})

describe('runSteps — input validation', () => {
  it('throws TypeError when steps is not an array', () => {
    expect(() => runSteps('nope', {})).toThrow(TypeError)
  })

  it('throws TypeError when a step is not a function', () => {
    expect(() => runSteps([(_c, next) => next(), 42], {})).toThrow(TypeError)
  })
})

describe('applyMiddleware — onion model', () => {
  it('runs before-next outside-in and after-next inside-out (shared log)', () => {
    const log = []
    const mw = (name) => (_ctx, next) => {
      log.push(`${name}↓`) // before next: on the way in
      next()
      log.push(`${name}↑`) // after next: as the stack unwinds
    }
    applyMiddleware([mw('a'), mw('b'), mw('c')])({})
    expect(log).toEqual(['a↓', 'b↓', 'c↓', 'c↑', 'b↑', 'a↑'])
  })

  it('returns a run function that threads and returns ctx', () => {
    const run = applyMiddleware([
      (ctx, next) => {
        ctx.steps = ['a']
        next()
      },
      (ctx, next) => {
        ctx.steps.push('b')
        next()
      },
    ])
    const ctx = {}
    expect(run(ctx)).toBe(ctx)
    expect(ctx.steps).toEqual(['a', 'b'])
  })

  it('short-circuits: a middleware that skips next stops the descent but upstream after-code still runs', () => {
    const log = []
    applyMiddleware([
      (_ctx, next) => {
        log.push('a↓')
        next()
        log.push('a↑') // still runs
      },
      (_ctx, _next) => {
        log.push('b (gate)') // never calls next
      },
      (_ctx, next) => {
        log.push('c↓') // unreached
        next()
      },
    ])({})
    expect(log).toEqual(['a↓', 'b (gate)', 'a↑'])
    expect(log).not.toContain('c↓')
  })

  it('is reusable across independent ctx objects', () => {
    const run = applyMiddleware([
      (ctx, next) => {
        ctx.seen = (ctx.seen ?? 0) + 1
        next()
      },
    ])
    const a = {}
    const b = {}
    run(a)
    run(b)
    run(a)
    expect(a.seen).toBe(2)
    expect(b.seen).toBe(1)
  })

  it('mutating the middleware array after construction does not change behavior', () => {
    const mws = [
      (ctx, next) => {
        ctx.n = 1
        next()
      },
    ]
    const run = applyMiddleware(mws)
    mws.push((ctx, next) => {
      ctx.n = 999 // must be ignored
      next()
    })
    const ctx = {}
    run(ctx)
    expect(ctx.n).toBe(1)
  })

  it('an empty middleware list returns a runner that just returns ctx', () => {
    const ctx = { untouched: true }
    expect(applyMiddleware([])(ctx)).toBe(ctx)
  })
})

describe('applyMiddleware — input validation', () => {
  it('throws TypeError synchronously when middlewares is not an array', () => {
    expect(() => applyMiddleware('nope')).toThrow(TypeError)
  })

  it('throws TypeError synchronously when a middleware is not a function', () => {
    expect(() => applyMiddleware([(_c, next) => next(), null])).toThrow(TypeError)
  })
})

describe('once — call-at-most-once guard', () => {
  it('invokes the wrapped fn on the first call and returns its result', () => {
    const wrapped = once((a, b) => a + b)
    expect(wrapped(2, 3)).toBe(5)
  })

  it('forwards all arguments to the wrapped fn', () => {
    let received
    const wrapped = once((...args) => {
      received = args
    })
    wrapped('x', 'y', 'z')
    expect(received).toEqual(['x', 'y', 'z'])
  })

  it('throws an Error (not a TypeError) on the second call', () => {
    const wrapped = once(() => 'ok')
    wrapped()
    let error
    try {
      wrapped()
    } catch (e) {
      error = e
    }
    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(TypeError)
    expect(error.message).toMatch(/already called/)
  })

  it('keeps throwing on every subsequent call, and never re-invokes the wrapped fn', () => {
    let calls = 0
    const wrapped = once(() => {
      calls += 1
    })
    wrapped()
    expect(() => wrapped()).toThrow(Error)
    expect(() => wrapped()).toThrow(Error)
    expect(calls).toBe(1) // fn ran exactly once
  })

  it('guards a next() handed to a chain: calling next twice throws', () => {
    // Ties the guard to the shape it prepares you for — a double-next.
    const doubleNext = (_ctx, next) => {
      next()
      next() // second call must throw
    }
    const run = applyMiddleware([
      (ctx, next) => doubleNext(ctx, once(next)),
    ])
    expect(() => run({})).toThrow(Error)
  })

  it('throws TypeError when fn is not a function', () => {
    expect(() => once(42)).toThrow(TypeError)
    expect(() => once(null)).toThrow(TypeError)
  })
})
