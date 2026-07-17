import { afterEach, describe, expect, it, vi } from 'vitest'
import { compose } from '../src/index.js'

afterEach(() => {
  vi.useRealTimers()
})

/** A promise you settle from the outside — for interleaving concurrent runs. */
function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('middleware compose — normal cases', () => {
  it('executes in exact onion order across awaits and timer delays', async () => {
    vi.useFakeTimers()
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const handler = compose([
      async (ctx, next) => {
        ctx.push('mw1-before')
        await wait(20)
        await next()
        ctx.push('mw1-after')
      },
      async (ctx, next) => {
        ctx.push('mw2-before')
        await next()
        await wait(10)
        ctx.push('mw2-after')
      },
      async (ctx, next) => {
        ctx.push('mw3-before')
        await wait(5)
        await next()
        ctx.push('mw3-after')
      },
    ])
    const ctx = []
    const done = handler(ctx)
    await vi.runAllTimersAsync()
    await done
    expect(ctx).toEqual([
      'mw1-before',
      'mw2-before',
      'mw3-before',
      'mw3-after',
      'mw2-after',
      'mw1-after',
    ])
  })

  it('all middleware share the same ctx object', async () => {
    const handler = compose([
      async (ctx, next) => {
        ctx.a = 1
        await next()
        ctx.afterSawB = ctx.b
      },
      async (ctx) => {
        ctx.b = ctx.a + 1
      },
    ])
    const ctx = {}
    await handler(ctx)
    expect(ctx).toEqual({ a: 1, b: 2, afterSawB: 2 })
  })

  it('resolves with the return value of the first middleware', async () => {
    const handler = compose([
      async (ctx, next) => {
        const inner = await next()
        return `outer(${inner ?? 'void'})`
      },
      async () => 'inner-value', // next() resolves to the downstream return value
    ])
    await expect(handler({})).resolves.toBe('outer(inner-value)')
  })

  it('invokes finalNext as the innermost next, with (ctx, next)', async () => {
    const finalNext = vi.fn(async (ctx) => {
      ctx.push('final')
    })
    const handler = compose([
      async (ctx, next) => {
        ctx.push('mw1-before')
        await next()
        ctx.push('mw1-after')
      },
    ])
    const ctx = []
    await handler(ctx, finalNext)
    expect(ctx).toEqual(['mw1-before', 'final', 'mw1-after'])
    expect(finalNext).toHaveBeenCalledWith(ctx, expect.any(Function))
  })

  it('is reusable across multiple independent ctx objects', async () => {
    let runs = 0
    const handler = compose([
      async (ctx, next) => {
        runs += 1
        ctx.run = runs
        await next()
      },
      async (ctx) => {
        ctx.doubled = ctx.run * 2
      },
    ])
    const first = {}
    const second = {}
    await handler(first)
    await handler(second)
    expect(first).toEqual({ run: 1, doubled: 2 })
    expect(second).toEqual({ run: 2, doubled: 4 })
  })

  it('works with a single middleware, with or without calling next', async () => {
    const withNext = compose([
      async (ctx, next) => {
        await next()
        ctx.done = true
      },
    ])
    const withoutNext = compose([
      async (ctx) => {
        ctx.done = true
      },
    ])
    const a = {}
    const b = {}
    await withNext(a)
    await withoutNext(b)
    expect(a.done).toBe(true)
    expect(b.done).toBe(true)
  })
})

describe('middleware compose — edge cases', () => {
  it('an empty array resolves (and calls finalNext when given)', async () => {
    await expect(compose([])({})).resolves.toBeUndefined()
    const finalNext = vi.fn()
    const ctx = {}
    await compose([])(ctx, finalNext)
    expect(finalNext).toHaveBeenCalledTimes(1)
    expect(finalNext).toHaveBeenCalledWith(ctx, expect.any(Function))
  })

  it('a middleware that skips next() short-circuits downstream; upstream after-code runs', async () => {
    const downstream = vi.fn()
    const handler = compose([
      async (ctx, next) => {
        ctx.push('mw1-before')
        await next()
        ctx.push('mw1-after')
      },
      async (ctx) => {
        ctx.push('mw2-short-circuit')
        // no next()
      },
      async (ctx, next) => {
        downstream()
        await next()
      },
    ])
    const ctx = []
    await handler(ctx)
    expect(ctx).toEqual(['mw1-before', 'mw2-short-circuit', 'mw1-after'])
    expect(downstream).not.toHaveBeenCalled()
  })

  it('calling next() twice rejects with the exact error message', async () => {
    const handler = compose([
      async (ctx, next) => {
        await next()
        await next()
      },
      async () => {},
    ])
    await expect(handler({})).rejects.toThrow('next() called multiple times')
  })

  it('an upstream try/catch around await next() recovers from a downstream throw', async () => {
    const handler = compose([
      async (ctx, next) => {
        ctx.push('mw1-before')
        await next()
        ctx.push('mw1-after')
      },
      async (ctx, next) => {
        try {
          await next()
        } catch (err) {
          ctx.push(`recovered:${err.message}`)
        }
      },
      async () => {
        throw new Error('mw3 exploded')
      },
    ])
    const ctx = []
    await expect(handler(ctx)).resolves.toBeUndefined()
    expect(ctx).toEqual(['mw1-before', 'recovered:mw3 exploded', 'mw1-after'])
  })

  it('an uncaught downstream error rejects the composed promise', async () => {
    const boom = new Error('uncaught')
    const afterNext = vi.fn()
    const handler = compose([
      async (ctx, next) => {
        await next()
        afterNext()
      },
      async () => {
        throw boom
      },
    ])
    await expect(handler({})).rejects.toBe(boom)
    expect(afterNext).not.toHaveBeenCalled()
  })

  it('a synchronous throw becomes a rejection — never a sync throw from the handler', async () => {
    const handler = compose([
      (ctx, next) => {
        // Not async, throws before returning a promise.
        throw new Error('sync boom')
      },
    ])
    let promise
    expect(() => {
      promise = handler({})
    }).not.toThrow()
    await expect(promise).rejects.toThrow('sync boom')
  })

  it('validates eagerly: non-array or non-function entries throw a synchronous TypeError', () => {
    expect(() => compose('not an array')).toThrow(TypeError)
    expect(() => compose(undefined)).toThrow(TypeError)
    expect(() => compose([async () => {}, 42])).toThrow(TypeError)
    expect(() => compose([null])).toThrow(TypeError)
  })

  it('is reentrant: concurrent runs on two ctx objects keep isolated state', async () => {
    const handler = compose([
      async (ctx, next) => {
        ctx.trace.push('outer-before')
        await next()
        ctx.trace.push('outer-after')
      },
      async (ctx) => {
        ctx.trace.push('inner-start')
        await ctx.gate.promise
        ctx.trace.push('inner-end')
      },
    ])
    const a = { trace: [], gate: deferred() }
    const b = { trace: [], gate: deferred() }
    const pa = handler(a)
    const pb = handler(b)

    b.gate.resolve() // finish B first, while A is still suspended mid-onion
    await pb
    expect(b.trace).toEqual(['outer-before', 'inner-start', 'inner-end', 'outer-after'])
    expect(a.trace).toEqual(['outer-before', 'inner-start'])

    a.gate.resolve()
    await pa
    expect(a.trace).toEqual(['outer-before', 'inner-start', 'inner-end', 'outer-after'])
  })

  it('the double-next guard is per-invocation: one bad run rejects, a concurrent run completes', async () => {
    const handler = compose([
      async (ctx, next) => {
        await next()
        if (ctx.misbehave) await next() // only the bad ctx calls next twice
        ctx.done = true
      },
      async (ctx) => {
        if (ctx.gate) await ctx.gate.promise
      },
    ])
    const bad = { misbehave: true }
    const good = { gate: deferred() }
    const pBad = handler(bad)
    const pGood = handler(good) // in flight while bad rejects

    await expect(pBad).rejects.toThrow('next() called multiple times')
    good.gate.resolve()
    await pGood
    expect(good.done).toBe(true)
  })

  it('mutating the input array after compose does not change the composed function', async () => {
    const middlewares = [
      async (ctx, next) => {
        ctx.push('original')
        await next()
      },
    ]
    const handler = compose(middlewares)
    middlewares.push(async (ctx) => {
      ctx.push('sneaky addition')
    })
    const ctx = []
    await handler(ctx)
    expect(ctx).toEqual(['original'])
  })
})
