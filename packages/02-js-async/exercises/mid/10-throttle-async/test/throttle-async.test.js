import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLimiter } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** Resolve with `value` after `ms` fake milliseconds. */
function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

/** Reject with `err` after `ms` fake milliseconds. */
function delayReject(ms, err) {
  return new Promise((_resolve, reject) => setTimeout(() => reject(err), ms))
}

/** Flush all pending microtasks (and any 0ms timers) under fake timers. */
const flush = () => vi.advanceTimersByTimeAsync(0)

/** A manually-controlled promise, so a test can hold a task open indefinitely. */
function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Build a task that tracks concurrency into the shared `state` high-water counter. */
function tracked(state, ms, value) {
  return () => {
    state.active++
    state.max = Math.max(state.max, state.active)
    return delay(ms, value).then((v) => {
      state.active--
      return v
    })
  }
}

describe('createLimiter — concurrency cap', () => {
  it('never exceeds maxConcurrency active tasks', async () => {
    const limit = createLimiter(2)
    const state = { active: 0, max: 0 }
    const tasks = [
      tracked(state, 10, 'a'),
      tracked(state, 10, 'b'),
      tracked(state, 20, 'c'),
      tracked(state, 10, 'd'),
      tracked(state, 10, 'e'),
    ]
    const ps = tasks.map(limit)
    await vi.advanceTimersByTimeAsync(100)
    const results = await Promise.all(ps)
    expect(results).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(state.max).toBe(2)
  })

  it('starts a queued task the instant a running slot frees (deferred-driven window)', async () => {
    const limit = createLimiter(2)
    const gates = Array.from({ length: 5 }, () => deferred())
    let started = 0
    const ps = gates.map((g) =>
      limit(() => {
        started++
        return g.promise
      }),
    )
    await flush()
    expect(started).toBe(2) // exactly maxConcurrency in flight

    gates[0].resolve('a')
    await flush()
    expect(started).toBe(3) // one slot freed → the 3rd starts

    gates[1].resolve('b')
    await flush()
    expect(started).toBe(4)

    gates[2].resolve('c')
    gates[3].resolve('d')
    gates[4].resolve('e')
    await flush()
    expect(started).toBe(5)

    await expect(Promise.all(ps)).resolves.toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('runs all tasks at once when maxConcurrency >= task count', async () => {
    const limit = createLimiter(10)
    const state = { active: 0, max: 0 }
    const ps = [
      tracked(state, 10, 1),
      tracked(state, 10, 2),
      tracked(state, 10, 3),
    ].map(limit)
    await vi.advanceTimersByTimeAsync(10)
    await Promise.all(ps)
    expect(state.max).toBe(3)
  })

  it('holds the cap under a larger load and returns results in input order', async () => {
    const limit = createLimiter(3)
    const state = { active: 0, max: 0 }
    const tasks = Array.from({ length: 12 }, (_, i) => tracked(state, 10, i))
    const ps = tasks.map(limit)
    await vi.advanceTimersByTimeAsync(100)
    const results = await Promise.all(ps)
    expect(results).toEqual(Array.from({ length: 12 }, (_, i) => i))
    expect(state.max).toBe(3)
  })
})

describe('createLimiter — ordering & results', () => {
  it('resolves each call with its own task result, in input order', async () => {
    const limit = createLimiter(2)
    const ps = [
      limit(() => delay(30, 'slow')),
      limit(() => delay(5, 'fast')),
      limit(() => delay(15, 'mid')),
    ]
    await vi.advanceTimersByTimeAsync(60)
    await expect(Promise.all(ps)).resolves.toEqual(['slow', 'fast', 'mid'])
  })

  it('preserves start order (FIFO) as slots free up', async () => {
    const limit = createLimiter(1)
    const order = []
    const make = (id) => () => {
      order.push(id)
      return delay(10, id)
    }
    const ps = ['a', 'b', 'c'].map((id) => limit(make(id)))
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all(ps)
    expect(order).toEqual(['a', 'b', 'c'])
  })

  it('queued tasks start only after a running slot frees', async () => {
    const limit = createLimiter(1)
    const started = []
    const make = (id) => () => {
      started.push(id)
      return delay(10, id)
    }
    limit(make('a'))
    limit(make('b'))
    // Only the first has started; b waits for the slot.
    await vi.advanceTimersByTimeAsync(0)
    expect(started).toEqual(['a'])
    await vi.advanceTimersByTimeAsync(10)
    expect(started).toEqual(['a', 'b'])
  })
})

describe('createLimiter — failure & sync tasks', () => {
  it('a rejecting task rejects only its own promise and frees its slot', async () => {
    const limit = createLimiter(1)
    const p1 = limit(() => delayReject(10, new Error('boom')))
    const p2 = limit(() => delay(10, 'ok'))
    // Attach the rejection handler now, before timers advance and p1 settles.
    const p1Result = p1.catch((e) => e)
    await vi.advanceTimersByTimeAsync(20)
    await expect(p2).resolves.toBe('ok')
    const err = await p1Result
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('boom')
  })

  it('a rejecting task frees its slot so the rest of the queue keeps draining', async () => {
    const limit = createLimiter(1)
    const order = []
    const ok = (id) => () => {
      order.push(id)
      return delay(10, id)
    }
    const bad = (id) => () => {
      order.push(id)
      return delayReject(10, new Error(id))
    }
    const p1 = limit(ok('a'))
    const p2 = limit(bad('x'))
    const p3 = limit(ok('b'))
    const p2Result = p2.catch((e) => e)
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all([p1, p3, p2Result])
    expect(order).toEqual(['a', 'x', 'b'])
  })

  it('normalizes a synchronous (non-promise) value task', async () => {
    const limit = createLimiter(1)
    await expect(limit(() => 42)).resolves.toBe(42)
  })

  it('normalizes a synchronous throw into a rejection and frees the slot', async () => {
    const limit = createLimiter(1)
    const p1 = limit(() => {
      throw new Error('sync boom')
    })
    const p2 = limit(() => 'after')
    const e1 = await p1.catch((e) => e)
    expect(e1).toBeInstanceOf(Error)
    expect(e1.message).toBe('sync boom')
    await expect(p2).resolves.toBe('after')
  })
})

describe('createLimiter — reuse & validation', () => {
  it('is reusable across successive waves and stays capped each time', async () => {
    const limit = createLimiter(2)
    const state = { active: 0, max: 0 }

    const wave1 = [
      tracked(state, 10, 'a'),
      tracked(state, 10, 'b'),
      tracked(state, 10, 'c'),
    ].map(limit)
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all(wave1)
    expect(state.max).toBe(2)
    expect(state.active).toBe(0)

    const wave2 = [
      tracked(state, 10, 'd'),
      tracked(state, 10, 'e'),
      tracked(state, 10, 'f'),
    ].map(limit)
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all(wave2)
    expect(state.max).toBe(2) // still capped on the second wave
    expect(state.active).toBe(0)
  })

  it('throws synchronously on an invalid maxConcurrency', () => {
    expect(() => createLimiter(0)).toThrow(RangeError)
    expect(() => createLimiter(-1)).toThrow(RangeError)
    expect(() => createLimiter(1.5)).toThrow(RangeError)
    expect(() => createLimiter('2')).toThrow(RangeError)
    expect(() => createLimiter(Number.NaN)).toThrow(RangeError)
    expect(() => createLimiter(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })
})
