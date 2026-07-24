import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runParallel, runSequential } from '../src/index.js'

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

describe('runSequential', () => {
  it('resolves to results in input order', async () => {
    const p = runSequential([
      () => delay(10, 'a'),
      () => delay(10, 'b'),
      () => delay(10, 'c'),
    ])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts each task only after the previous finishes (3×100ms ≈ 300ms total)', async () => {
    const started = []
    const make = (id) => () => {
      started.push(id)
      return delay(100, id)
    }
    const p = runSequential([make('a'), make('b'), make('c')])
    // A parallel implementation would have started all three already.
    expect(started).toEqual(['a'])
    await vi.advanceTimersByTimeAsync(100)
    expect(started).toEqual(['a', 'b'])
    await vi.advanceTimersByTimeAsync(100)
    expect(started).toEqual(['a', 'b', 'c'])
    await vi.advanceTimersByTimeAsync(100)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves input order even when a later task finishes sooner', async () => {
    const p = runSequential([() => delay(30, 'slow'), () => delay(5, 'fast')])
    await vi.advanceTimersByTimeAsync(35)
    await expect(p).resolves.toEqual(['slow', 'fast'])
  })

  it('resolves to [] for an empty task list', async () => {
    await expect(runSequential([])).resolves.toEqual([])
  })
})

describe('runParallel', () => {
  it('resolves to results in input order regardless of settle order', async () => {
    const p = runParallel([
      () => delay(30, 'slow'),
      () => delay(5, 'fast'),
      () => delay(15, 'mid'),
    ])
    await vi.advanceTimersByTimeAsync(30)
    await expect(p).resolves.toEqual(['slow', 'fast', 'mid'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('runs all tasks at once — 3×100ms finishes in ~100ms, not 300ms', async () => {
    let done = false
    const p = runParallel([
      () => delay(100, 'a'),
      () => delay(100, 'b'),
      () => delay(100, 'c'),
    ]).then((r) => {
      done = true
      return r
    })
    await vi.advanceTimersByTimeAsync(100)
    // A solution that serialized these would still need 200ms more here.
    expect(done).toBe(true)
    await expect(p).resolves.toEqual(['a', 'b', 'c'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts every task synchronously before any timer advances', async () => {
    const started = []
    const make = (id) => () => {
      started.push(id)
      return delay(100, id)
    }
    const p = runParallel([make('a'), make('b'), make('c')])
    expect(started).toEqual(['a', 'b', 'c'])
    await vi.advanceTimersByTimeAsync(100)
    await p
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resolves to [] for an empty task list', async () => {
    await expect(runParallel([])).resolves.toEqual([])
  })
})
