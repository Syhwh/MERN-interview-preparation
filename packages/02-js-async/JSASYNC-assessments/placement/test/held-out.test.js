import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  attempt,
  getUserBadge,
  runConcurrent,
  runSequential,
  sequenceSteps,
  withCleanup,
} from '../src/index.js'

/** Resolve with `value` after `ms` fake milliseconds. */
function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

/** Attach settle-tracking to a promise without consuming its rejection. */
function trackSettled(promise) {
  const state = { settled: false }
  promise.then(
    () => {
      state.settled = true
    },
    () => {
      state.settled = true
    },
  )
  return state
}

describe('promise-chaining', () => {
  it('a rejection in the FIRST call propagates unchanged and the second call never fires', async () => {
    const boom = new Error('user not found')
    const getTeam = vi.fn(() => Promise.resolve({ id: 't', name: 'never' }))
    const api = { getUser: () => Promise.reject(boom), getTeam }
    const caught = await getUserBadge(api, 'missing').then(
      () => 'resolved',
      (e) => e,
    )
    expect(caught, 'the first rejection must reach the caller as the same error').toBe(boom)
    expect(getTeam, 'getTeam must not be called when getUser rejected').not.toHaveBeenCalled()
  })

  it('sequenceSteps adopts plain (non-promise) step returns into the chain', async () => {
    const result = await sequenceSteps(1, [
      (n) => n + 1, // plain value, not a promise
      (n) => Promise.resolve(n * 10),
      (n) => `v${n}`,
    ])
    expect(
      result,
      'a plain return value was not threaded — chaining must adopt non-promise values too',
    ).toBe('v20')
    await expect(sequenceSteps('seed', [])).resolves.toBe('seed')
  })

  it('sequenceSteps propagates a non-Error rejection value as-is', async () => {
    const reason = { code: 'E_LIMIT', retryAfter: 30 }
    const caught = await sequenceSteps(0, [
      (n) => Promise.resolve(n + 1),
      () => Promise.reject(reason),
    ]).then(
      () => 'resolved',
      (e) => e,
    )
    expect(caught, 'the rejection reason must not be wrapped in a new Error').toBe(reason)
  })
})

describe('sequential-vs-parallel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    expect(vi.getTimerCount(), 'timer leak — a test left pending timers').toBe(0)
    vi.useRealTimers()
  })

  it('runSequential with mixed durations (10+20+30ms) settles at the SUM, t=60ms', async () => {
    const p = runSequential([() => delay(10, 'a'), () => delay(20, 'b'), () => delay(30, 'c')])
    const state = trackSettled(p)
    await vi.advanceTimersByTimeAsync(50)
    expect(
      state.settled,
      'sequential branch resolved before t=60ms — some tasks overlapped instead of running one at a time',
    ).toBe(false)
    await vi.advanceTimersByTimeAsync(10)
    expect(state.settled, 'sequential branch still pending at t=60ms').toBe(true)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
  })

  it('runConcurrent with mixed durations (10/20/30ms) settles at the MAX, t=30ms', async () => {
    const p = runConcurrent([() => delay(30, 'slow'), () => delay(10, 'fast'), () => delay(20, 'mid')])
    const state = trackSettled(p)
    await vi.advanceTimersByTimeAsync(29)
    expect(state.settled, 'settled before the slowest task finished').toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(
      state.settled,
      'parallel branch still pending at t=30ms — tasks ran sequentially (total would be 60ms)',
    ).toBe(true)
    await expect(p).resolves.toEqual(['slow', 'fast', 'mid'])
  })

  it('runSequential has not invoked a later factory while an earlier task is still pending', async () => {
    const third = vi.fn(() => delay(10, 3))
    const p = runSequential([() => delay(100, 1), () => delay(100, 2), third])
    await vi.advanceTimersByTimeAsync(150) // inside task 2's window
    expect(
      third,
      'the third factory ran while the second task was still pending — factories were invoked eagerly',
    ).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(60)
    await expect(p).resolves.toEqual([1, 2, 3])
  })
})

describe('await-error-handling', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    expect(vi.getTimerCount(), 'timer leak — a test left pending timers').toBe(0)
    vi.useRealTimers()
  })

  it('attempt treats a plain (non-promise) return as success', async () => {
    await expect(attempt(() => 'plain')).resolves.toEqual({ ok: true, value: 'plain' })
  })

  it('withCleanup still runs cleanup when the task throws SYNCHRONOUSLY', async () => {
    const boom = new Error('sync explosion')
    const cleanup = vi.fn()
    let caught
    try {
      await withCleanup(() => {
        throw boom
      }, cleanup)
    } catch (e) {
      caught = e
    }
    expect(
      caught,
      'a synchronous throw bypassed the handler — task() must be called where try/finally can see it',
    ).toBe(boom)
    expect(cleanup, 'cleanup must run even for a synchronous throw').toHaveBeenCalledTimes(1)
  })

  it('withCleanup awaits an async cleanup before settling', async () => {
    const p = withCleanup(
      () => Promise.resolve('done'),
      () => delay(50, undefined),
    )
    const state = trackSettled(p)
    await vi.advanceTimersByTimeAsync(0) // flush microtasks only
    expect(
      state.settled,
      'settled before the async cleanup finished — cleanup must be awaited, not fire-and-forget',
    ).toBe(false)
    await vi.advanceTimersByTimeAsync(50)
    expect(state.settled).toBe(true)
    await expect(p).resolves.toBe('done')
  })
})
