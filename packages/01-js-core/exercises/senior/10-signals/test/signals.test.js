import { describe, expect, it, vi } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import { batch, computed, effect, signal, untracked } from '../src/index.js'

// ---------------------------------------------------------------------------
// signal — reads, writes, equality
// ---------------------------------------------------------------------------

describe('signal', () => {
  describe('correctness', () => {
    it('reads and writes a value', () => {
      const s = signal(1)
      expect(s.get()).toBe(1)
      s.set(2)
      expect(s.get()).toBe(2)
    })

    it('set accepts an updater function of the previous value', () => {
      const s = signal(10)
      s.set((prev) => prev + 5)
      expect(s.get()).toBe(15)
    })
  })

  describe('Object.is equality short-circuit', () => {
    it('an equal write notifies nobody; a NaN→NaN write is also equal', () => {
      const s = signal(1)
      const runs = vi.fn(() => s.get())
      effect(runs)
      expect(runs).toHaveBeenCalledTimes(1)
      s.set(1) // equal → no notify
      expect(runs).toHaveBeenCalledTimes(1)
      s.set(Number.NaN)
      expect(runs).toHaveBeenCalledTimes(2)
      s.set(Number.NaN) // Object.is(NaN, NaN) → equal → no notify
      expect(runs).toHaveBeenCalledTimes(2)
    })

    it('treats +0 and -0 as different (Object.is), unlike ===', () => {
      const s = signal(0)
      const runs = vi.fn(() => s.get())
      effect(runs)
      s.set(-0) // Object.is(0, -0) === false → a real change
      expect(runs).toHaveBeenCalledTimes(2)
    })
  })
})

// ---------------------------------------------------------------------------
// computed — lazy & cached
// ---------------------------------------------------------------------------

describe('computed', () => {
  describe('correctness', () => {
    it('derives from signals and stays in sync', () => {
      const a = signal(2)
      const b = signal(3)
      const sum = computed(() => a.get() + b.get())
      expect(sum.get()).toBe(5)
      a.set(10)
      expect(sum.get()).toBe(13)
    })
  })

  describe('laziness & caching', () => {
    it('is not evaluated until first .get()', () => {
      const s = signal(1)
      const spy = vi.fn(() => s.get() * 2)
      computed(spy)
      expect(spy).not.toHaveBeenCalled() // creation alone must not evaluate
    })

    it('caches: reading twice with no dependency change computes once', () => {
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

    it('does NOT recompute when a dep changes but its own value is unchanged', () => {
      const n = signal(1)
      const positive = computed(() => n.get() > 0) // true
      const spy = vi.fn(() => (positive.get() ? 'pos' : 'neg'))
      const label = computed(spy)

      expect(label.get()).toBe('pos')
      expect(spy).toHaveBeenCalledTimes(1)
      n.set(2) // n changed, but `positive` is still true
      expect(label.get()).toBe('pos')
      expect(spy).toHaveBeenCalledTimes(1) // label NOT recomputed (CHECK → CLEAN)
      n.set(-1) // now `positive` flips to false
      expect(label.get()).toBe('neg')
      expect(spy).toHaveBeenCalledTimes(2)
    })
  })

  describe('nested computed dirty propagation', () => {
    it('keeps computed-of-computed-of-… in sync', () => {
      const a = signal(1)
      const b = computed(() => a.get() + 1) // 2
      const c = computed(() => b.get() * 10) // 20
      const d = computed(() => c.get() + b.get()) // 22
      expect(d.get()).toBe(22)
      a.set(2) // b=3, c=30, d=33
      expect(d.get()).toBe(33)
    })
  })

  describe('determinism', () => {
    it('reads consistently across repeated calls', () => {
      const a = signal(3)
      const sq = computed(() => a.get() * a.get())
      expectDeterministic(() => sq.get())
    })
  })
})

// ---------------------------------------------------------------------------
// effect — running, cleanup, dispose
// ---------------------------------------------------------------------------

describe('effect', () => {
  describe('correctness', () => {
    it('runs immediately and on dependency change', () => {
      const s = signal('a')
      const seen = []
      effect(() => seen.push(s.get()))
      expect(seen).toEqual(['a'])
      s.set('b')
      expect(seen).toEqual(['a', 'b'])
    })
  })

  describe('cleanup lifecycle', () => {
    it('runs the returned cleanup before each re-run', () => {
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

    it('runs cleanup before each re-run and once more on dispose, in order', () => {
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
  })

  describe('dispose', () => {
    it('halts all future re-runs', () => {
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

    it('is idempotent: disposing twice runs cleanup only once', () => {
      const cleanup = vi.fn()
      const dispose = effect(() => cleanup)
      dispose()
      dispose()
      expect(cleanup).toHaveBeenCalledTimes(1)
    })
  })

  describe('dynamic dependencies', () => {
    it('a dep no longer read stops re-triggering the effect', () => {
      const useB = signal(true)
      const b = signal('x')
      const runs = vi.fn(() => {
        if (useB.get()) b.get()
      })
      effect(runs)
      expect(runs).toHaveBeenCalledTimes(1)
      b.set('y') // b is a dep → re-runs
      expect(runs).toHaveBeenCalledTimes(2)
      useB.set(false) // re-runs; this run does NOT read b
      expect(runs).toHaveBeenCalledTimes(3)
      b.set('z') // b is no longer a dependency → no re-run
      expect(runs).toHaveBeenCalledTimes(3)
    })

    it('a dep read again is re-subscribed after having been dropped', () => {
      const useB = signal(true)
      const b = signal('x')
      const runs = vi.fn(() => {
        if (useB.get()) b.get()
      })
      effect(runs)
      useB.set(false) // drops b (run #2)
      b.set('y') // ignored — not a dep
      expect(runs).toHaveBeenCalledTimes(2)
      useB.set(true) // re-reads b, re-subscribes (run #3)
      expect(runs).toHaveBeenCalledTimes(3)
      b.set('z') // b is a dep again → re-runs
      expect(runs).toHaveBeenCalledTimes(4)
    })
  })
})

// ---------------------------------------------------------------------------
// untracked
// ---------------------------------------------------------------------------

describe('untracked', () => {
  it('reads inside untracked do not subscribe the active observer', () => {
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

  it('returns the callback’s value', () => {
    const b = signal(7)
    expect(untracked(() => b.get() + 1)).toBe(8)
  })
})

// ---------------------------------------------------------------------------
// batch
// ---------------------------------------------------------------------------

describe('batch', () => {
  it('coalesces multiple writes into a single effect run', () => {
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

  it('two writes to the SAME signal in a batch re-run an effect once', () => {
    const s = signal(0)
    const runs = vi.fn(() => s.get())
    effect(runs)
    batch(() => {
      s.set(1)
      s.set(2)
    })
    expect(runs).toHaveBeenCalledTimes(2)
    expect(s.get()).toBe(2) // final value, not an intermediate
  })

  it('nested batches flush only at the outermost commit', () => {
    const s = signal(0)
    const runs = vi.fn(() => s.get())
    effect(runs)
    batch(() => {
      s.set(1)
      batch(() => {
        s.set(2)
      })
      // inner batch committed but must NOT have flushed yet
      expect(runs).toHaveBeenCalledTimes(1)
      s.set(3)
    })
    expect(runs).toHaveBeenCalledTimes(2)
    expect(s.get()).toBe(3)
  })

  it('returns the callback’s value', () => {
    expect(batch(() => 42)).toBe(42)
  })
})

// ---------------------------------------------------------------------------
// glitch-freedom — the core senior signal
// ---------------------------------------------------------------------------

describe('glitch-freedom', () => {
  it('diamond: one write re-runs the effect exactly once with consistent values', () => {
    const a = signal(1)
    const b = computed(() => a.get() + 1)
    const c = computed(() => a.get() + 10)
    const observed = []
    const runs = vi.fn(() => observed.push([b.get(), c.get()]))
    effect(runs)

    expect(runs).toHaveBeenCalledTimes(1)
    expect(observed).toEqual([[2, 11]])
    a.set(2)
    expect(runs).toHaveBeenCalledTimes(2) // exactly once more — no double-run
    expect(observed).toEqual([
      [2, 11],
      [3, 12], // both consistent with a === 2 — never a stale/fresh mix
    ])
  })

  it('an effect reading an unchanged computed does not re-run (no wasted work)', () => {
    const n = signal(1)
    const positive = computed(() => n.get() > 0)
    const runs = vi.fn(() => positive.get())
    effect(runs)
    expect(runs).toHaveBeenCalledTimes(1)
    n.set(2) // positive stays true → effect must NOT re-run
    expect(runs).toHaveBeenCalledTimes(1)
    n.set(-1) // positive flips → effect re-runs
    expect(runs).toHaveBeenCalledTimes(2)
  })
})

// ---------------------------------------------------------------------------
// scheduling — reentrancy & isolation
// ---------------------------------------------------------------------------

describe('scheduling', () => {
  it('a write inside a flush is drained by the same flush (no nested flush glitch)', () => {
    const a = signal(0)
    const b = signal(0)
    effect(() => b.set(a.get() * 2)) // effect1: derives b from a via a write
    const seen = []
    effect(() => seen.push(b.get())) // effect2: observes b
    expect(seen).toEqual([0])
    a.set(5) // effect1 re-runs → b becomes 10 → effect2 runs once
    expect(seen).toEqual([0, 10])
  })

  it('independent graphs do not cross-trigger (no leaked scheduling state)', () => {
    const a1 = signal(0)
    const a2 = signal(0)
    const runs1 = vi.fn(() => a1.get())
    const runs2 = vi.fn(() => a2.get())
    effect(runs1)
    effect(runs2)
    a1.set(1)
    expect(runs1).toHaveBeenCalledTimes(2)
    expect(runs2).toHaveBeenCalledTimes(1) // untouched
  })
})

// ---------------------------------------------------------------------------
// complexity — CI-safe: caching kills exponential diamond blowup
// ---------------------------------------------------------------------------

describe('complexity — diamond chain', () => {
  it('a deep chain of diamonds resolves in linear time, not exponential', () => {
    // Each layer feeds two computeds that both feed the next layer. Without
    // per-node caching, reading the tail costs O(2^layers) evaluations
    // (~1e9 here) and times out; a lazy, cached pull is linear.
    const LAYERS = 30
    const a = signal(1)
    let prev = computed(() => a.get())
    for (let i = 0; i < LAYERS; i++) {
      const p = prev
      const left = computed(() => p.get() + 1)
      const right = computed(() => p.get() + 1)
      prev = computed(() => left.get() + right.get())
    }
    // closed form: f(p) = 2p + 2, p0 = a  →  p_L = 2^L * (a + 2) - 2
    expect(prev.get()).toBe(2 ** LAYERS * (1 + 2) - 2)
    a.set(2)
    expect(prev.get()).toBe(2 ** LAYERS * (2 + 2) - 2)
  })
})
