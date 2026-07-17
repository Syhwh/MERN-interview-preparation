import { describe, expect, it, vi } from 'vitest'
import { batch, computed, effect, signal, untracked } from '../src/index.js'

describe('signals — normal cases', () => {
  it('signal get() and set()', () => {
    const s = signal(1)
    expect(s.get()).toBe(1)
    s.set(2)
    expect(s.get()).toBe(2)
  })

  it('set accepts an updater function', () => {
    const s = signal(10)
    s.set((prev) => prev + 5)
    expect(s.get()).toBe(15)
  })

  it('computed derives and stays in sync', () => {
    const a = signal(2)
    const b = signal(3)
    const sum = computed(() => a.get() + b.get())
    expect(sum.get()).toBe(5)
    a.set(10)
    expect(sum.get()).toBe(13)
  })

  it('effect runs immediately and on dependency change', () => {
    const s = signal('a')
    const seen = []
    effect(() => seen.push(s.get()))
    expect(seen).toEqual(['a'])
    s.set('b')
    expect(seen).toEqual(['a', 'b'])
  })

  it('an effect may return a cleanup that runs before each re-run', () => {
    const s = signal(0)
    const log = []
    effect(() => {
      const v = s.get()
      log.push(`run:${v}`)
      return () => log.push(`cleanup:${v}`)
    })
    s.set(1)
    expect(log).toEqual(['run:0', 'cleanup:0', 'run:1'])
  })

  it('batch coalesces multiple writes into a single effect run', () => {
    const a = signal(1)
    const b = signal(2)
    const runs = vi.fn(() => a.get() + b.get())
    effect(runs)
    expect(runs).toHaveBeenCalledTimes(1)
    batch(() => {
      a.set(10)
      b.set(20)
    })
    expect(runs).toHaveBeenCalledTimes(2) // one run for the whole batch
    expect(runs).toHaveLastReturnedWith(30)
  })
})

describe('signals — edge cases', () => {
  it('batch coalescing: two sets in a batch re-run an effect once', () => {
    const s = signal(0)
    const runs = vi.fn(() => s.get())
    effect(runs)
    expect(runs).toHaveBeenCalledTimes(1)
    batch(() => {
      s.set(1)
      s.set(2)
    })
    expect(runs).toHaveBeenCalledTimes(2)
    expect(s.get()).toBe(2)
  })

  it('computed is lazy: not evaluated until first .get()', () => {
    const s = signal(1)
    const spy = vi.fn(() => s.get() * 2)
    const doubled = computed(spy)
    expect(spy).not.toHaveBeenCalled() // creation does not evaluate
    expect(doubled.get()).toBe(2)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('computed caches: reading twice with no dep change computes once', () => {
    const s = signal(5)
    const spy = vi.fn(() => s.get() * 2)
    const doubled = computed(spy)
    expect(doubled.get()).toBe(10)
    expect(doubled.get()).toBe(10)
    expect(spy).toHaveBeenCalledTimes(1)
    s.set(6)
    expect(doubled.get()).toBe(12)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('computed does NOT recompute when a dep changes but its own value does not', () => {
    const n = signal(1)
    const positive = computed(() => n.get() > 0) // true
    const spy = vi.fn(() => (positive.get() ? 'pos' : 'neg'))
    const label = computed(spy)

    expect(label.get()).toBe('pos')
    expect(spy).toHaveBeenCalledTimes(1)

    n.set(2) // n changed, but `positive` is still true
    expect(label.get()).toBe('pos')
    expect(spy).toHaveBeenCalledTimes(1) // label NOT recomputed

    n.set(-1) // now `positive` flips to false
    expect(label.get()).toBe('neg')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('glitch-free diamond: one write re-runs the effect exactly once, consistently', () => {
    const a = signal(1)
    const b = computed(() => a.get() + 1)
    const c = computed(() => a.get() + 10)
    const observed = []
    const runs = vi.fn(() => observed.push([b.get(), c.get()]))
    effect(runs)

    expect(runs).toHaveBeenCalledTimes(1)
    expect(observed).toEqual([[2, 11]])

    a.set(2)
    expect(runs).toHaveBeenCalledTimes(2) // exactly once more — no glitch
    expect(observed).toEqual([
      [2, 11],
      [3, 12], // both derived values consistent with a === 2
    ])
  })

  it('effect cleanup runs before each re-run and on dispose, in order', () => {
    const s = signal(0)
    const log = []
    const dispose = effect(() => {
      const v = s.get()
      log.push(`run:${v}`)
      return () => log.push(`cleanup:${v}`)
    })
    s.set(1)
    s.set(2)
    dispose()
    expect(log).toEqual([
      'run:0',
      'cleanup:0',
      'run:1',
      'cleanup:1',
      'run:2',
      'cleanup:2', // final cleanup on dispose
    ])
  })

  it('dynamic dependencies: a dep no longer read stops re-triggering the effect', () => {
    const useB = signal(true)
    const b = signal('x')
    const runs = vi.fn(() => {
      if (useB.get()) b.get()
    })
    effect(runs)
    expect(runs).toHaveBeenCalledTimes(1)

    b.set('y') // useB is true → b is a dep → re-runs
    expect(runs).toHaveBeenCalledTimes(2)

    useB.set(false) // re-runs; this run does NOT read b
    expect(runs).toHaveBeenCalledTimes(3)

    b.set('z') // b is no longer a dependency → no re-run
    expect(runs).toHaveBeenCalledTimes(3)
  })

  it('untracked reads do not subscribe the effect', () => {
    const a = signal(1)
    const b = signal(2)
    const runs = vi.fn(() => {
      a.get()
      untracked(() => b.get())
    })
    effect(runs)
    expect(runs).toHaveBeenCalledTimes(1)

    b.set(20) // read under untracked → no subscription → no re-run
    expect(runs).toHaveBeenCalledTimes(1)

    a.set(10) // tracked dep → re-runs
    expect(runs).toHaveBeenCalledTimes(2)
  })

  it('Object.is equality short-circuits notification', () => {
    const s = signal(1)
    const runs = vi.fn(() => s.get())
    effect(runs)
    expect(runs).toHaveBeenCalledTimes(1)
    s.set(1) // equal → no notify
    expect(runs).toHaveBeenCalledTimes(1)
    s.set(NaN)
    expect(runs).toHaveBeenCalledTimes(2)
    s.set(NaN) // Object.is(NaN, NaN) → equal → no notify
    expect(runs).toHaveBeenCalledTimes(2)
  })

  it('dispose halts all future re-runs', () => {
    const s = signal(0)
    const runs = vi.fn(() => s.get())
    const dispose = effect(runs)
    s.set(1)
    expect(runs).toHaveBeenCalledTimes(2)
    dispose()
    s.set(2)
    s.set(3)
    expect(runs).toHaveBeenCalledTimes(2)
  })

  it('nested computed dirty propagation stays in sync', () => {
    const a = signal(1)
    const b = computed(() => a.get() + 1) // 2
    const c = computed(() => b.get() * 10) // 20
    const d = computed(() => c.get() + b.get()) // 22
    expect(d.get()).toBe(22)
    a.set(2)
    // b=3, c=30, d=33
    expect(d.get()).toBe(33)
  })
})
