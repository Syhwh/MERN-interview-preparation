import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  attempt,
  getUserBadge,
  runConcurrent,
  runSequential,
  sequenceSteps,
  withCleanup,
} from '../src/index.js'

/** Minimal fake API for the promise-chaining thread. */
function makeApi(overrides = {}) {
  return {
    getUser: (userId) =>
      Promise.resolve({ id: userId, name: 'Ada', teamId: 'team-1' }),
    getTeam: (teamId) => Promise.resolve({ id: teamId, name: 'Compilers' }),
    ...overrides,
  }
}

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
  it('getUserBadge returns the chain itself — a promise the caller can await', () => {
    const result = getUserBadge(makeApi(), 'u1')
    expect(
      typeof result?.then,
      'getUserBadge returned a non-thenable — the chain was created but not returned',
    ).toBe('function')
  })

  it('getUserBadge resolves to the badge built from two chained calls', async () => {
    const calls = []
    const api = makeApi({
      getUser: (userId) => {
        calls.push(['getUser', userId])
        return Promise.resolve({ id: userId, name: 'Grace', teamId: 'team-9' })
      },
      getTeam: (teamId) => {
        calls.push(['getTeam', teamId])
        return Promise.resolve({ id: teamId, name: 'Systems' })
      },
    })
    await expect(getUserBadge(api, 'u42')).resolves.toBe('Grace @ Systems')
    expect(calls, 'getTeam must be called with the teamId from getUser result').toEqual([
      ['getUser', 'u42'],
      ['getTeam', 'team-9'],
    ])
  })

  it('a rejection in the second call reaches one catch at the call site, unchanged', async () => {
    const boom = new Error('team service down')
    const api = makeApi({ getTeam: () => Promise.reject(boom) })
    const caught = await getUserBadge(api, 'u1').then(
      () => 'resolved',
      (e) => e,
    )
    expect(
      caught,
      'rejection was swallowed or wrapped — a nested chain without return loses the error',
    ).toBe(boom)
  })

  it('sequenceSteps threads each step result into the next step', async () => {
    const received = []
    const result = await sequenceSteps(2, [
      (n) => {
        received.push(n)
        return Promise.resolve(n * 10)
      },
      (n) => {
        received.push(n)
        return Promise.resolve(n + 1)
      },
      (n) => {
        received.push(n)
        return Promise.resolve(`final:${n}`)
      },
    ])
    expect(
      received,
      'a step received undefined — a .then callback did not return the next promise/value',
    ).toEqual([2, 20, 21])
    expect(result).toBe('final:21')
  })

  it('sequenceSteps: a mid-pipeline rejection skips later steps and propagates', async () => {
    const boom = new Error('step 2 failed')
    const third = vi.fn((n) => Promise.resolve(n))
    const caught = await sequenceSteps('seed', [
      (s) => Promise.resolve(`${s}+1`),
      () => Promise.reject(boom),
      third,
    ]).then(
      () => 'resolved',
      (e) => e,
    )
    expect(caught, 'the original error must propagate through the chain').toBe(boom)
    expect(third, 'steps after a rejection must never run').not.toHaveBeenCalled()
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

  it('runSequential resolves results in input order', async () => {
    const p = runSequential([() => delay(10, 'a'), () => delay(10, 'b'), () => delay(10, 'c')])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
  })

  it('runSequential starts a task only after the previous one settles', async () => {
    const order = []
    const make = (id, ms) => () => {
      order.push(`start:${id}`)
      return delay(ms, id).then((v) => {
        order.push(`end:${id}`)
        return v
      })
    }
    const p = runSequential([make('x', 50), make('y', 10)])
    await vi.advanceTimersByTimeAsync(60)
    await p
    expect(
      order,
      'y started before x ended — the tasks were launched together instead of awaited one at a time',
    ).toEqual(['start:x', 'end:x', 'start:y', 'end:y'])
  })

  it('runSequential of 3 × 100ms tasks takes 300ms — still pending at t=100ms', async () => {
    const p = runSequential([() => delay(100, 1), () => delay(100, 2), () => delay(100, 3)])
    const state = trackSettled(p)
    await vi.advanceTimersByTimeAsync(100)
    expect(
      state.settled,
      'sequential branch resolved at t=100ms — the tasks ran in parallel',
    ).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    expect(state.settled, 'sequential branch still pending at t=300ms').toBe(true)
    await expect(p).resolves.toEqual([1, 2, 3])
  })

  it('runConcurrent invokes every factory up front and keeps input order in the results', async () => {
    const started = []
    const make = (id, ms) => () => {
      started.push(id)
      return delay(ms, id)
    }
    const p = runConcurrent([make('slow', 30), make('fast', 5), make('mid', 15)])
    expect(
      started,
      'not all factories were invoked before the first task settled — tasks are being serialized',
    ).toEqual(['slow', 'fast', 'mid'])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['slow', 'fast', 'mid'])
  })

  it('runConcurrent of 3 × 100ms tasks resolves at t=100ms, not t=300ms', async () => {
    const p = runConcurrent([() => delay(100, 'a'), () => delay(100, 'b'), () => delay(100, 'c')])
    const state = trackSettled(p)
    await vi.advanceTimersByTimeAsync(100)
    expect(
      state.settled,
      'parallel branch still pending at t=100ms — tasks ran sequentially (total would be 300ms)',
    ).toBe(true)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
  })

  it('both resolve to [] for an empty task list', async () => {
    await expect(runSequential([])).resolves.toEqual([])
    await expect(runConcurrent([])).resolves.toEqual([])
  })
})

describe('await-error-handling', () => {
  it('attempt resolves { ok: true, value } on success', async () => {
    await expect(attempt(() => Promise.resolve(42))).resolves.toEqual({
      ok: true,
      value: 42,
    })
  })

  it('attempt catches a SYNCHRONOUS throw from fn (kind: "sync")', async () => {
    const boom = new TypeError('bad argument')
    const result = await attempt(() => {
      throw boom
    })
    expect(
      result,
      'a synchronous throw escaped — fn() must be called inside try/catch, .catch() alone cannot see it',
    ).toEqual({ ok: false, error: boom, kind: 'sync' })
    expect(result.error).toBeInstanceOf(TypeError)
  })

  it('attempt catches a REJECTED promise from fn (kind: "async") with the original error', async () => {
    const boom = new RangeError('out of range')
    const result = await attempt(() => Promise.reject(boom))
    expect(
      result,
      'a rejected promise escaped or the error was wrapped — await the result inside try/catch',
    ).toEqual({ ok: false, error: boom, kind: 'async' })
    expect(result.error, 'error must be the original instance, not a copy or string').toBe(boom)
  })

  it('withCleanup runs cleanup after success and resolves with the task value', async () => {
    const events = []
    const value = await withCleanup(
      () => Promise.resolve('payload').then((v) => (events.push('task'), v)),
      () => {
        events.push('cleanup')
      },
    )
    expect(value).toBe('payload')
    expect(events, 'cleanup must run on the success path too, after the task').toEqual([
      'task',
      'cleanup',
    ])
  })

  it('withCleanup runs cleanup on failure and rejects with the ORIGINAL error', async () => {
    const boom = new Error('write failed')
    const cleanup = vi.fn()
    let caught
    try {
      await withCleanup(() => Promise.reject(boom), cleanup)
    } catch (e) {
      caught = e
    }
    expect(
      caught,
      'the task error was swallowed or replaced — rethrow the original after cleanup',
    ).toBe(boom)
    expect(cleanup, 'cleanup must run on the failure path').toHaveBeenCalledTimes(1)
  })
})
