import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

describe('all — correctness', () => {
  it('fulfills in INPUT order even when settlement order is reversed', async () => {
    const p = all([delayed(30, 'slowest'), delayed(10, 'fastest'), 'sync'])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['slowest', 'fastest', 'sync'])
  })

  it('passes non-promise values through in place', async () => {
    await expect(all([1, 'two', null, undefined])).resolves.toEqual([1, 'two', null, undefined])
  })

  it('adopts plain thenable entries, not just native promises', async () => {
    const thenable = { then: (res) => res('viaThenable') }
    await expect(all([thenable, 'plain'])).resolves.toEqual(['viaThenable', 'plain'])
  })

  it('the same promise appearing twice fills two independent slots', async () => {
    const shared = delayed(5, 'shared')
    const p = all([shared, delayed(10, 'own'), shared])
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toEqual(['shared', 'own', 'shared'])
  })
})

describe('all — fail-fast & leak safety', () => {
  it('rejects with the first rejection, before slower entries settle', async () => {
    const boom = new Error('upstream down')
    const p = all([delayed(50, 'never observed'), delayedReject(10, boom)])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(10) // only the rejecting entry has settled
    expect(await caught).toBe(boom)
  })

  it('ignores later rejections after it already rejected fail-fast (no unhandled rejection)', async () => {
    const first = new Error('first failure')
    const p = all([delayedReject(5, first), delayedReject(10, new Error('second failure'))])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(10) // both rejections fire; the loser must be handled
    expect(await caught).toBe(first)
    await flushMicrotasks()
  })
})

describe('allSettled — correctness', () => {
  it('reports mixed outcomes in input order and never rejects', async () => {
    const boom = new Error('flaky')
    const p = allSettled([delayed(20, 'ok'), delayedReject(5, boom), 'sync'])
    await vi.advanceTimersByTimeAsync(20)
    await expect(p).resolves.toEqual([
      { status: 'fulfilled', value: 'ok' },
      { status: 'rejected', reason: boom },
      { status: 'fulfilled', value: 'sync' },
    ])
  })

  it('an all-rejecting input still resolves (never rejects) with every rejection recorded', async () => {
    const a = new Error('a')
    const b = new Error('b')
    const p = allSettled([delayedReject(5, a), delayedReject(10, b)])
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toEqual([
      { status: 'rejected', reason: a },
      { status: 'rejected', reason: b },
    ])
  })
})

describe('any — correctness', () => {
  it('the first FULFILLMENT wins, even when an earlier entry rejected first', async () => {
    const p = any([
      delayedReject(5, new Error('replica 1 down')),
      delayed(10, 'replica 2 healthy'),
      delayed(50, 'replica 3 healthy'),
    ])
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toBe('replica 2 healthy')
  })

  it('a synchronous value fulfills immediately, alongside a rejecting entry', async () => {
    // No timer advance: the sync value resolves on microtasks; the rejecting entry
    // never fires (its timer is never advanced) so nothing leaks.
    const p = any([delayedReject(5, new Error('down')), 'sync'])
    await expect(p).resolves.toBe('sync')
  })

  it('rejects with AggregateError when ALL reject, .errors in INPUT order', async () => {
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
})

describe('race — correctness', () => {
  it('settles with the first fulfillment', async () => {
    const p = race([delayed(20, 'slow'), delayed(5, 'fast')])
    await vi.advanceTimersByTimeAsync(5)
    await expect(p).resolves.toBe('fast')
  })

  it('settles with the first rejection when it comes first', async () => {
    const boom = new Error('fastest was a failure')
    const p = race([delayed(20, 'slow'), delayedReject(5, boom)])
    const caught = p.catch((e) => e)
    await vi.advanceTimersByTimeAsync(5)
    expect(await caught).toBe(boom)
  })

  it('a synchronous value beats timer-delayed promises', async () => {
    // Promise.resolve(value) settles on the microtask queue, before any (fake) timer.
    const p = race(['sync', delayed(5, 'slow')])
    await expect(p).resolves.toBe('sync')
  })

  it('ignores a losing rejection after the winner (no unhandled rejection)', async () => {
    const p = race([delayed(5, 'winner'), delayedReject(10, new Error('late loser'))])
    await vi.advanceTimersByTimeAsync(10) // let the loser reject too
    await expect(p).resolves.toBe('winner')
    // race() must have attached a rejection handler to the loser at subscription time;
    // an unhandledRejection here would fail the test run.
    await flushMicrotasks()
  })
})

describe('combinators — iterable generality', () => {
  it('accepts a generator as input (single-shot, no length)', async () => {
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

  it('rejects the returned promise if the iterable throws while iterating (not a sync throw)', async () => {
    const boom = new Error('bad iterator')
    const badIterable = {
      [Symbol.iterator]() {
        return {
          next() {
            throw boom
          },
        }
      },
    }
    // The for…of runs inside the executor, so iteration errors reject rather than throw.
    await expect(all(badIterable)).rejects.toBe(boom)
    await expect(any(badIterable)).rejects.toBe(boom)
  })
})

describe('combinators — empty iterable (the vacuous cases)', () => {
  it('all and allSettled fulfill [] for an empty iterable', async () => {
    await expect(all([])).resolves.toEqual([])
    await expect(allSettled(new Set())).resolves.toEqual([])
  })

  it('any([]) rejects immediately with an AggregateError with empty .errors', async () => {
    // No timer advance — must settle on microtasks alone.
    const error = await any([]).catch((e) => e)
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
})

describe('combinators — asynchronous settlement (never sync)', () => {
  it('all-synchronous inputs still fulfill asynchronously (microtask, not sync)', async () => {
    let observed
    all([1, 2, 3]).then((values) => {
      observed = values
    })
    expect(observed).toBeUndefined() // nothing may settle synchronously
    await flushMicrotasks()
    expect(observed).toEqual([1, 2, 3])
  })

  it('all-synchronous allSettled and any also defer to a microtask', async () => {
    let settledObserved
    let anyObserved
    allSettled(['x']).then((r) => {
      settledObserved = r
    })
    any(['y']).then((v) => {
      anyObserved = v
    })
    expect(settledObserved).toBeUndefined()
    expect(anyObserved).toBeUndefined()
    await flushMicrotasks()
    expect(settledObserved).toEqual([{ status: 'fulfilled', value: 'x' }])
    expect(anyObserved).toBe('y')
  })
})

describe('combinators — determinism', () => {
  it('all returns a fresh, independent array each call', async () => {
    const items = [1, 2, 3]
    const a = await all(items)
    const b = await all(items)
    expect(a).toEqual([1, 2, 3])
    expect(b).toEqual([1, 2, 3])
    expect(a).not.toBe(b) // no shared/leaked results buffer between calls
  })
})
