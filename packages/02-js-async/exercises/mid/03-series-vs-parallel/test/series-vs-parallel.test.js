import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapSeries, runParallel, runSeries } from '../src/index.js'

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

describe('runSeries — normal cases', () => {
  it('resolves to results in input order', async () => {
    const p = runSeries([() => delay(10, 'a'), () => delay(10, 'b'), () => delay(10, 'c')])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
  })

  it('runs tasks strictly one at a time (a later task starts only after the previous settles)', async () => {
    const order = []
    const make = (id, ms) => () => {
      order.push(`start:${id}`)
      return delay(ms, id).then((v) => {
        order.push(`end:${id}`)
        return v
      })
    }
    const p = runSeries([make('x', 50), make('y', 10)])
    await vi.advanceTimersByTimeAsync(60)
    await p
    // y does not start until x has ended, despite y being faster.
    expect(order).toEqual(['start:x', 'end:x', 'start:y', 'end:y'])
  })

  it('preserves input order even when later tasks finish sooner', async () => {
    const p = runSeries([() => delay(30, 'slow'), () => delay(5, 'fast')])
    await vi.advanceTimersByTimeAsync(35)
    await expect(p).resolves.toEqual(['slow', 'fast'])
  })
})

describe('runParallel — normal cases', () => {
  it('resolves to results in input order regardless of settle order', async () => {
    const p = runParallel([() => delay(30, 'slow'), () => delay(5, 'fast'), () => delay(15, 'mid')])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['slow', 'fast', 'mid'])
  })

  it('starts every task immediately (finishes in max-duration time, not sum)', async () => {
    const started = []
    const make = (id, ms) => () => {
      started.push(id)
      return delay(ms, id)
    }
    const p = runParallel([make('a', 100), make('b', 100), make('c', 100)])
    // All three started synchronously before any timer advanced.
    expect(started).toEqual(['a', 'b', 'c'])
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
  })
})

describe('mapSeries — normal cases', () => {
  it('maps items sequentially, passing (item, index)', async () => {
    const seen = []
    const p = mapSeries(['a', 'b', 'c'], (item, index) => {
      seen.push([item, index])
      return delay(5, `${item}${index}`)
    })
    await vi.advanceTimersByTimeAsync(15)
    await expect(p).resolves.toEqual(['a0', 'b1', 'c2'])
    expect(seen).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ])
  })
})

describe('runSeries / runParallel / mapSeries — edge cases', () => {
  it('runSeries resolves to [] for an empty task list', async () => {
    await expect(runSeries([])).resolves.toEqual([])
  })

  it('runParallel resolves to [] for an empty task list', async () => {
    await expect(runParallel([])).resolves.toEqual([])
  })

  it('mapSeries resolves to [] for an empty item list', async () => {
    await expect(mapSeries([], async (x) => x)).resolves.toEqual([])
  })

  it('runSeries with a single task resolves to a one-element array', async () => {
    const p = runSeries([() => delay(5, 'only')])
    await vi.advanceTimersByTimeAsync(5)
    await expect(p).resolves.toEqual(['only'])
  })

  it('runSeries stops on rejection — later tasks are never started', async () => {
    const third = vi.fn(() => delay(5, 'third'))
    const failAfter = (ms) =>
      new Promise((_resolve, reject) => setTimeout(() => reject(new Error('boom')), ms))
    const p = runSeries([() => delay(5, 'first'), () => failAfter(5), third]).catch((e) => e)
    await vi.advanceTimersByTimeAsync(20)
    const err = await p
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('boom')
    expect(third).not.toHaveBeenCalled()
  })

  it('runParallel starts all tasks but rejects as soon as the first one rejects', async () => {
    const started = []
    const make = (id, ms, fail) => () => {
      started.push(id)
      return fail
        ? new Promise((_r, reject) => setTimeout(() => reject(new Error(id)), ms))
        : delay(ms, id)
    }
    const p = runParallel([make('slow', 1000, false), make('fail', 10, true)]).catch((e) => e)
    expect(started).toEqual(['slow', 'fail']) // both started synchronously
    await vi.advanceTimersByTimeAsync(10)
    const err = await p
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('fail')
  })
})
