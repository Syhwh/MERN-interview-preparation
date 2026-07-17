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

describe('createLimiter — normal cases', () => {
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

  it('runs all tasks at once when maxConcurrency >= task count', async () => {
    const limit = createLimiter(10)
    const state = { active: 0, max: 0 }
    const ps = [tracked(state, 10, 1), tracked(state, 10, 2), tracked(state, 10, 3)].map(limit)
    await vi.advanceTimersByTimeAsync(10)
    await Promise.all(ps)
    expect(state.max).toBe(3)
  })
})

describe('createLimiter — edge cases', () => {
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

  it('throws synchronously on an invalid maxConcurrency', () => {
    expect(() => createLimiter(0)).toThrow(RangeError)
    expect(() => createLimiter(-1)).toThrow(RangeError)
    expect(() => createLimiter(1.5)).toThrow(RangeError)
    expect(() => createLimiter('2')).toThrow(RangeError)
  })
})
