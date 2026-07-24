import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import {
  deferToMacrotask,
  flushMicrotasks,
  recordOrder,
  runSequenced,
} from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('recordOrder — correctness', () => {
  it('drains by tier: sync first, then the shared microtask queue, then timers', async () => {
    const p = recordOrder([
      { kind: 'then', fn: () => 'A' },
      { kind: 'sync', fn: () => 'B' },
      { kind: 'macrotask', fn: () => 'C' },
      { kind: 'microtask', fn: () => 'D' },
      { kind: 'await', fn: () => 'E' },
      { kind: 'sync', fn: () => 'F' },
      { kind: 'then', fn: () => 'G' },
      { kind: 'macrotask', fn: () => 'H' },
    ])
    await vi.advanceTimersByTimeAsync(0)
    await expect(p).resolves.toEqual(['B', 'F', 'A', 'D', 'E', 'G', 'C', 'H'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a second permutation drains the same way (no lucky ordering)', async () => {
    const p = recordOrder([
      { kind: 'macrotask', fn: () => 't1' },
      { kind: 'await', fn: () => 'a' },
      { kind: 'sync', fn: () => 's1' },
      { kind: 'microtask', fn: () => 'm' },
      { kind: 'sync', fn: () => 's2' },
      { kind: 'then', fn: () => 'p' },
    ])
    await vi.advanceTimersByTimeAsync(0)
    await expect(p).resolves.toEqual(['s1', 's2', 'a', 'm', 'p', 't1'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('one step of each kind, listed slowest-first, still logs sync → micro → macro', async () => {
    const p = recordOrder([
      { kind: 'macrotask', fn: () => 'MA' },
      { kind: 'then', fn: () => 'TH' },
      { kind: 'microtask', fn: () => 'MI' },
      { kind: 'await', fn: () => 'AW' },
      { kind: 'sync', fn: () => 'SY' },
    ])
    await vi.advanceTimersByTimeAsync(0)
    await expect(p).resolves.toEqual(['SY', 'TH', 'MI', 'AW', 'MA'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('queueMicrotask, .then, and await resumption share ONE FIFO queue (input order wins)', async () => {
    await expect(
      recordOrder([
        { kind: 'await', fn: () => 1 },
        { kind: 'microtask', fn: () => 2 },
        { kind: 'then', fn: () => 3 },
        { kind: 'microtask', fn: () => 4 },
        { kind: 'await', fn: () => 5 },
        { kind: 'then', fn: () => 6 },
      ]),
    ).resolves.toEqual([1, 2, 3, 4, 5, 6])
  })

  it('resolves [] for an empty steps array', async () => {
    await expect(recordOrder([])).resolves.toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('recordOrder — defined behavior for tricky inputs', () => {
  it('logs whatever each fn returns, including undefined and falsy values', async () => {
    await expect(
      recordOrder([
        { kind: 'sync', fn: () => undefined },
        { kind: 'microtask', fn: () => 0 },
        { kind: 'then', fn: () => '' },
      ]),
    ).resolves.toEqual([undefined, 0, ''])
  })

  it('rejects (never throws synchronously) when a sync step fn throws', async () => {
    const boom = new Error('sync boom')
    let p
    expect(() => {
      p = recordOrder([
        {
          kind: 'sync',
          fn: () => {
            throw boom
          },
        },
      ])
    }).not.toThrow()
    await expect(p).rejects.toBe(boom)
  })

  it('rejects with the error when a scheduled (microtask) step fn throws', async () => {
    const boom = new Error('micro boom')
    await expect(
      recordOrder([
        { kind: 'sync', fn: () => 'ok' },
        {
          kind: 'microtask',
          fn: () => {
            throw boom
          },
        },
      ]),
    ).rejects.toBe(boom)
  })

  it('does not mutate the steps array (deep-frozen input works)', async () => {
    const steps = deepFreeze([
      { kind: 'sync', fn: () => 1 },
      { kind: 'then', fn: () => 2 },
    ])
    await expect(recordOrder(steps)).resolves.toEqual([1, 2])
  })
})

describe('recordOrder — input validation', () => {
  it('throws TypeError when steps is not an array', () => {
    expect(() => recordOrder(null)).toThrow(TypeError)
    expect(() => recordOrder('sync')).toThrow(TypeError)
    expect(() => recordOrder({ kind: 'sync', fn: () => {} })).toThrow(TypeError)
  })

  it('throws TypeError on a non-object step', () => {
    expect(() => recordOrder([null])).toThrow(TypeError)
    expect(() => recordOrder(['sync'])).toThrow(TypeError)
  })

  it('throws TypeError on an unknown kind', () => {
    expect(() => recordOrder([{ kind: 'animationFrame', fn: () => {} }])).toThrow(
      TypeError,
    )
  })

  it('throws TypeError when step.fn is not a function', () => {
    expect(() => recordOrder([{ kind: 'sync', fn: 'nope' }])).toThrow(TypeError)
  })

  it('validates eagerly: no fn runs and nothing is scheduled when a later step is invalid', () => {
    const first = vi.fn(() => 'first')
    expect(() =>
      recordOrder([
        { kind: 'sync', fn: first },
        { kind: 'macrotask', fn: 'not-a-function' },
      ]),
    ).toThrow(TypeError)
    expect(first).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('flushMicrotasks — correctness', () => {
  it('resolves only after every microtask queued before the call has run', async () => {
    const log = []
    queueMicrotask(() => log.push('m1'))
    Promise.resolve().then(() => log.push('m2'))
    queueMicrotask(() => log.push('m3'))
    expect(log).toEqual([]) // nothing has drained yet — still the same sync tick
    await flushMicrotasks()
    expect(log).toEqual(['m1', 'm2', 'm3'])
  })

  it('never runs timers — a pending setTimeout(0) stays pending across the flush', async () => {
    const log = []
    setTimeout(() => log.push('timer'), 0)
    queueMicrotask(() => log.push('micro'))
    await flushMicrotasks()
    expect(log).toEqual(['micro'])
    expect(vi.getTimerCount()).toBe(1) // the timer is untouched
    await vi.advanceTimersByTimeAsync(0)
    expect(log).toEqual(['micro', 'timer'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('back-to-back flushes each drain what was queued before them', async () => {
    const log = []
    queueMicrotask(() => log.push('a'))
    await flushMicrotasks()
    expect(log).toEqual(['a'])
    queueMicrotask(() => log.push('b'))
    await flushMicrotasks()
    expect(log).toEqual(['a', 'b'])
  })
})

describe('runSequenced — correctness', () => {
  it('resolves with results in task order for a sync/async mix', async () => {
    await expect(
      runSequenced([() => 1, async () => 2, () => Promise.resolve(3)]),
    ).resolves.toEqual([1, 2, 3])
  })

  it('runs strictly one at a time: start/end pairs never interleave', async () => {
    const log = []
    const make = (i) => async () => {
      log.push(`start${i}`)
      await null
      log.push(`end${i}`)
      return i
    }
    await expect(runSequenced([make(0), make(1), make(2)])).resolves.toEqual([0, 1, 2])
    // A map + Promise.all shape would log start0,start1,start2 first.
    expect(log).toEqual(['start0', 'end0', 'start1', 'end1', 'start2', 'end2'])
  })

  it("waits for the previous task's whole microtask chain before starting the next", async () => {
    const log = []
    const chained = () =>
      Promise.resolve()
        .then(() => log.push('c1'))
        .then(() => log.push('c2'))
        .then(() => log.push('c3'))
    const next = () => {
      log.push('next-start')
    }
    await runSequenced([chained, next])
    expect(log).toEqual(['c1', 'c2', 'c3', 'next-start'])
  })

  it('resolves [] for an empty tasks array', async () => {
    await expect(runSequenced([])).resolves.toEqual([])
  })
})

describe('runSequenced — errors & validation', () => {
  it('rejects with the task error and never starts later tasks (async rejection)', async () => {
    const boom = new Error('task 1 failed')
    const later = vi.fn()
    await expect(
      runSequenced([() => 'ok', () => Promise.reject(boom), later]),
    ).rejects.toBe(boom)
    expect(later).not.toHaveBeenCalled()
  })

  it('rejects with the task error and never starts later tasks (sync throw)', async () => {
    const boom = new Error('task threw')
    const later = vi.fn()
    await expect(
      runSequenced([
        () => {
          throw boom
        },
        later,
      ]),
    ).rejects.toBe(boom)
    expect(later).not.toHaveBeenCalled()
  })

  it('throws TypeError synchronously when tasks is not an array', () => {
    expect(() => runSequenced(null)).toThrow(TypeError)
    expect(() => runSequenced(() => {})).toThrow(TypeError)
  })

  it('throws TypeError synchronously on a non-function element, before any task runs', () => {
    const never = vi.fn()
    expect(() => runSequenced([never, 'nope'])).toThrow(TypeError)
    expect(never).not.toHaveBeenCalled()
  })
})

describe('deferToMacrotask — correctness', () => {
  it('runs fn only after all microtasks queued in the same tick', async () => {
    const log = []
    deferToMacrotask(() => log.push('deferred'))
    queueMicrotask(() => log.push('m1'))
    Promise.resolve().then(() => log.push('m2'))
    await vi.advanceTimersByTimeAsync(0)
    expect(log).toEqual(['m1', 'm2', 'deferred'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a self-requeueing microtask chain (bounded) fully drains before the deferred fn', async () => {
    const log = []
    deferToMacrotask(() => log.push('timer'))
    let remaining = 50
    await new Promise((resolve) => {
      const chain = () => {
        log.push('micro')
        if (--remaining > 0) queueMicrotask(chain)
        else resolve()
      }
      queueMicrotask(chain)
    })
    // All 50 generations ran and the macrotask STILL has not fired: starvation.
    expect(log).toHaveLength(50)
    expect(log).not.toContain('timer')
    await vi.advanceTimersByTimeAsync(0)
    expect(log[50]).toBe('timer')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('runs fn exactly once when never cancelled', async () => {
    const fn = vi.fn()
    deferToMacrotask(fn)
    await vi.advanceTimersByTimeAsync(50)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('deferToMacrotask — cancellation & validation', () => {
  it('cancel() before the fire returns true, fn never runs, and no timer leaks', async () => {
    const fn = vi.fn()
    const handle = deferToMacrotask(fn)
    expect(handle.cancel()).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(50)
    expect(fn).not.toHaveBeenCalled()
  })

  it('cancel() after the fire is a no-op returning false', async () => {
    const fn = vi.fn()
    const handle = deferToMacrotask(fn)
    await vi.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(handle.cancel()).toBe(false)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('cancel() is idempotent: second call returns false, fn still never runs', async () => {
    const fn = vi.fn()
    const handle = deferToMacrotask(fn)
    expect(handle.cancel()).toBe(true)
    expect(handle.cancel()).toBe(false)
    await vi.advanceTimersByTimeAsync(50)
    expect(fn).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('throws TypeError on a non-function and schedules nothing', () => {
    expect(() => deferToMacrotask('nope')).toThrow(TypeError)
    expect(() => deferToMacrotask()).toThrow(TypeError)
    expect(vi.getTimerCount()).toBe(0)
  })
})
