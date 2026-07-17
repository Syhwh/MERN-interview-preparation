import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { vi } from 'vitest'
import { all, allSettled, any, race } from '../src/index.js'

const delayed = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms))
const delayedReject = (ms, reason) =>
  new Promise((_resolve, reject) => setTimeout(() => reject(reason), ms))

/** Flush enough microtask turns for any pending handler chain to drain. */
async function flushMicrotasks(turns = 10) {
  for (let i = 0; i < turns; i++) await null
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('promise combinators — normal cases', () => {
  it('all: fulfills in INPUT order even when settlement order is reversed', async () => {
    const p = all([delayed(30, 'slowest'), delayed(10, 'fastest'), 'sync'])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['slowest', 'fastest', 'sync'])
  })

  it('all: passes non-promise values through', async () => {
    await expect(all([1, 'two', null, undefined])).resolves.toEqual([1, 'two', null, undefined])
  })

  it('all: rejects with the first rejection, before slower entries settle (fail-fast)', async () => {
    const boom = new Error('upstream down')
    const p = all([delayed(50, 'never observed'), delayedReject(10, boom)])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(10) // only the rejecting entry has settled
    expect(await caught).toBe(boom)
  })

  it('allSettled: reports mixed outcomes in input order and never rejects', async () => {
    const boom = new Error('flaky')
    const p = allSettled([delayed(20, 'ok'), delayedReject(5, boom), 'sync'])
    await vi.advanceTimersByTimeAsync(20)
    await expect(p).resolves.toEqual([
      { status: 'fulfilled', value: 'ok' },
      { status: 'rejected', reason: boom },
      { status: 'fulfilled', value: 'sync' },
    ])
  })

  it('any: first FULFILLMENT wins, even when an earlier entry rejected first', async () => {
    const p = any([
      delayedReject(5, new Error('replica 1 down')),
      delayed(10, 'replica 2 healthy'),
      delayed(50, 'replica 3 healthy'),
    ])
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toBe('replica 2 healthy')
  })

  it('any: rejects with AggregateError when ALL reject, .errors in input order', async () => {
    const first = new Error('first in input, settles last')
    const second = new Error('second in input, settles first')
    const p = any([delayedReject(20, first), delayedReject(5, second)])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(20)
    const error = await caught
    expect(error).toBeInstanceOf(AggregateError)
    expect(error.errors).toEqual([first, second]) // input order, not settlement order
    expect(error.message).toMatch(/all promises were rejected/i)
  })

  it('race: settles with the first fulfillment', async () => {
    const p = race([delayed(20, 'slow'), delayed(5, 'fast')])
    await vi.advanceTimersByTimeAsync(5)
    await expect(p).resolves.toBe('fast')
  })

  it('race: settles with the first rejection when it comes first', async () => {
    const boom = new Error('fastest was a failure')
    const p = race([delayed(20, 'slow'), delayedReject(5, boom)])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(5)
    expect(await caught).toBe(boom)
  })
})

describe('promise combinators — edge cases', () => {
  it('accepts a generator as input', async () => {
    function* sources() {
      yield delayed(10, 'a')
      yield 'b'
      yield delayed(5, 'c')
    }
    const p = all(sources())
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
  })

  it('accepts a Set as input', async () => {
    const boom = new Error('nope')
    const p = allSettled(new Set([delayed(5, 'x'), delayedReject(10, boom)]))
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toEqual([
      { status: 'fulfilled', value: 'x' },
      { status: 'rejected', reason: boom },
    ])
  })

  it('all and allSettled fulfill [] for an empty iterable', async () => {
    await expect(all([])).resolves.toEqual([])
    await expect(allSettled(new Set())).resolves.toEqual([])
  })

  it('any([]) rejects immediately with an AggregateError with empty .errors', async () => {
    const error = await any([]).catch((e) => e) // no timer advance — must settle on microtasks alone
    expect(error).toBeInstanceOf(AggregateError)
    expect(error.errors).toEqual([])
  })

  it('race([]) stays pending forever', async () => {
    let settled = false
    race([]).then(
      () => {
        settled = true
      },
      () => {
        settled = true
      },
    )
    await vi.advanceTimersByTimeAsync(10_000) // sentinel: plenty of time + microtask flushes
    expect(settled).toBe(false)
  })

  it('the same promise appearing twice fills two independent slots', async () => {
    const shared = delayed(5, 'shared')
    const p = all([shared, delayed(10, 'own'), shared])
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toEqual(['shared', 'own', 'shared'])
  })

  it('all-synchronous inputs still fulfill asynchronously (microtask, not sync)', async () => {
    let observed
    all([1, 2, 3]).then((values) => {
      observed = values
    })
    expect(observed).toBeUndefined() // nothing may settle synchronously
    await flushMicrotasks()
    expect(observed).toEqual([1, 2, 3])
  })

  it('race ignores a losing rejection after the winner (and does not unhandled-reject)', async () => {
    const p = race([delayed(5, 'winner'), delayedReject(10, new Error('late loser'))])
    await vi.advanceTimersByTimeAsync(10) // let the loser reject too
    await expect(p).resolves.toBe('winner')
    // The loser's rejection must have a handler attached by race() itself —
    // an unhandledRejection here would fail the test run.
    await flushMicrotasks()
  })

  it('all ignores later rejections after it already rejected fail-fast', async () => {
    const first = new Error('first failure')
    const p = all([delayedReject(5, first), delayedReject(10, new Error('second failure'))])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(10) // both rejections fire
    expect(await caught).toBe(first)
  })
})
