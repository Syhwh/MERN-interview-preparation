import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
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

/** Reject with `err` after `ms` fake milliseconds. */
function failAfter(ms, err) {
  return new Promise((_resolve, reject) => setTimeout(() => reject(err), ms))
}

describe('runSeries', () => {
  describe('correctness', () => {
    it('resolves to results in input order', async () => {
      const p = runSeries([() => delay(10, 'a'), () => delay(10, 'b'), () => delay(10, 'c')])
      await vi.advanceTimersByTimeAsync(30)
      await expect(p).resolves.toEqual(['a', 'b', 'c'])
    })

    it('runs tasks strictly one at a time (later starts only after the previous settles)', async () => {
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

  describe('edge cases', () => {
    it('resolves to [] for an empty task list', async () => {
      await expect(runSeries([])).resolves.toEqual([])
    })

    it('resolves a single task to a one-element array', async () => {
      const p = runSeries([() => delay(5, 'only')])
      await vi.advanceTimersByTimeAsync(5)
      await expect(p).resolves.toEqual(['only'])
    })
  })

  describe('failure semantics', () => {
    it('stops on the first rejection — later task factories are never invoked', async () => {
      const third = vi.fn(() => delay(5, 'third'))
      const p = runSeries([
        () => delay(5, 'first'),
        () => failAfter(5, new Error('boom')),
        third,
      ]).catch((e) => e)
      await vi.advanceTimersByTimeAsync(20)
      const err = await p
      expect(err).toBeInstanceOf(Error)
      expect(err.message).toBe('boom')
      expect(third).not.toHaveBeenCalled()
    })
  })

  describe('purity', () => {
    it('does not mutate the input task array', async () => {
      const tasks = deepFreeze([() => delay(5, 'a'), () => delay(5, 'b')])
      const p = runSeries(tasks)
      await vi.advanceTimersByTimeAsync(10)
      await expect(p).resolves.toEqual(['a', 'b'])
    })
  })
})

describe('runParallel', () => {
  describe('correctness', () => {
    it('resolves to results in input order regardless of settle order', async () => {
      const p = runParallel([
        () => delay(30, 'slow'),
        () => delay(5, 'fast'),
        () => delay(15, 'mid'),
      ])
      await vi.advanceTimersByTimeAsync(30)
      await expect(p).resolves.toEqual(['slow', 'fast', 'mid'])
    })

    it('starts every task synchronously (finishes in max-duration time, not the sum)', async () => {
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

  describe('edge cases', () => {
    it('resolves to [] for an empty task list', async () => {
      await expect(runParallel([])).resolves.toEqual([])
    })

    it('resolves a single task to a one-element array', async () => {
      const p = runParallel([() => delay(5, 'only')])
      await vi.advanceTimersByTimeAsync(5)
      await expect(p).resolves.toEqual(['only'])
    })
  })

  describe('failure semantics', () => {
    it('starts all tasks but rejects as soon as the first one rejects', async () => {
      const started = []
      const make = (id, ms, fail) => () => {
        started.push(id)
        return fail ? failAfter(ms, new Error(id)) : delay(ms, id)
      }
      const p = runParallel([make('slow', 1000, false), make('fail', 10, true)]).catch((e) => e)
      expect(started).toEqual(['slow', 'fail']) // both started synchronously
      await vi.advanceTimersByTimeAsync(10)
      const err = await p
      expect(err).toBeInstanceOf(Error)
      expect(err.message).toBe('fail')
    })
  })

  describe('purity', () => {
    it('does not mutate the input task array', async () => {
      const tasks = deepFreeze([() => delay(5, 'a'), () => delay(5, 'b')])
      const p = runParallel(tasks)
      await vi.advanceTimersByTimeAsync(5)
      await expect(p).resolves.toEqual(['a', 'b'])
    })
  })
})

describe('mapSeries', () => {
  describe('correctness', () => {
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

    it('awaits each item before starting the next (strictly sequential)', async () => {
      const order = []
      const p = mapSeries(['x', 'y'], (item, index) => {
        order.push(`start:${item}`)
        return delay(index === 0 ? 50 : 10, item).then((v) => {
          order.push(`end:${item}`)
          return v
        })
      })
      await vi.advanceTimersByTimeAsync(60)
      await p
      expect(order).toEqual(['start:x', 'end:x', 'start:y', 'end:y'])
    })

    it('preserves input order even when a later item resolves sooner', async () => {
      const p = mapSeries([30, 5], (ms) => delay(ms, `t${ms}`))
      await vi.advanceTimersByTimeAsync(35)
      await expect(p).resolves.toEqual(['t30', 't5'])
    })
  })

  describe('edge cases', () => {
    it('resolves to [] for an empty item list', async () => {
      await expect(mapSeries([], async (x) => x)).resolves.toEqual([])
    })

    it('stops on the first rejection — later items are never processed', async () => {
      const seen = []
      const p = mapSeries(['a', 'b', 'c'], (item) => {
        seen.push(item)
        if (item === 'b') return failAfter(5, new Error('stop-at-b'))
        return delay(5, item)
      }).catch((e) => e)
      await vi.advanceTimersByTimeAsync(20)
      const err = await p
      expect(err).toBeInstanceOf(Error)
      expect(err.message).toBe('stop-at-b')
      expect(seen).toEqual(['a', 'b'])
    })
  })

  describe('purity', () => {
    it('does not mutate the input item array', async () => {
      const items = deepFreeze([1, 2, 3])
      const p = mapSeries(items, (n) => delay(5, n * 2))
      await vi.advanceTimersByTimeAsync(15)
      await expect(p).resolves.toEqual([2, 4, 6])
    })
  })
})
