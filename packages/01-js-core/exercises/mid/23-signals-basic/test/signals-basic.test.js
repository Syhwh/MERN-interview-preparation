import { describe, expect, it, vi } from 'vitest'
import { computed, effect, signal } from '../src/index.js'

// ---------------------------------------------------------------------------
// Layer 1/2 — signal correctness, including the updater-fn overload and the
// documented "wrap a function value" escape hatch.
// ---------------------------------------------------------------------------
describe('signal — correctness', () => {
  it('exposes get() and set()', () => {
    const count = signal(0)
    expect(count.get()).toBe(0)
    count.set(5)
    expect(count.get()).toBe(5)
  })

  it('set accepts an updater function (prev) => next', () => {
    const count = signal(10)
    count.set((prev) => prev + 1)
    count.set((prev) => prev * 2)
    expect(count.get()).toBe(22)
  })

  it('stores a function value when wrapped as set(() => fn)', () => {
    const handler = () => 'hi'
    const s = signal(null)
    s.set(() => handler) // updater returns the fn to store
    expect(s.get()).toBe(handler)
  })
})

// ---------------------------------------------------------------------------
// Layer 1 — computed derivations, including derived-of-derived and the
// computed-inside-effect nesting (correct current-observer save/restore).
// ---------------------------------------------------------------------------
describe('computed — correctness', () => {
  it('derives from a signal and reflects updates', () => {
    const n = signal(3)
    const doubled = computed(() => n.get() * 2)
    expect(doubled.get()).toBe(6)
    n.set(4)
    expect(doubled.get()).toBe(8)
  })

  it('supports computed-of-computed (stays in sync through the chain)', () => {
    const a = signal(2)
    const b = computed(() => a.get() + 1) // 3
    const c = computed(() => b.get() * 10) // 30
    expect(c.get()).toBe(30)
    a.set(3)
    expect(c.get()).toBe(40)
  })

  it('an effect reading a computed re-runs when the computed’s signal changes', () => {
    const price = signal(100)
    const withTax = computed(() => price.get() * 1.1)
    const seen = []
    effect(() => seen.push(Math.round(withTax.get())))
    expect(seen).toEqual([110])
    price.set(200)
    expect(seen).toEqual([110, 220])
  })
})

// ---------------------------------------------------------------------------
// Layer 1 — effect: runs immediately, re-runs on dependency change, and the
// dependency union across multiple signals.
// ---------------------------------------------------------------------------
describe('effect — correctness', () => {
  it('runs once immediately', () => {
    const spy = vi.fn()
    effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('re-runs when a signal it read changes (several updates in order)', () => {
    const n = signal(1)
    const seen = []
    effect(() => seen.push(n.get()))
    n.set(2)
    n.set(3)
    expect(seen).toEqual([1, 2, 3])
  })

  it('reading two signals re-runs when EITHER changes', () => {
    const x = signal(1)
    const y = signal(2)
    const sums = []
    effect(() => sums.push(x.get() + y.get()))
    expect(sums).toEqual([3])
    x.set(10)
    expect(sums).toEqual([3, 12])
    y.set(20)
    expect(sums).toEqual([3, 12, 30])
  })

  it('multiple effects on one signal all re-run', () => {
    const n = signal(0)
    const a = []
    const b = []
    effect(() => a.push(n.get()))
    effect(() => b.push(n.get()))
    n.set(1)
    expect(a).toEqual([0, 1])
    expect(b).toEqual([0, 1])
  })
})

// ---------------------------------------------------------------------------
// Layer 7 — Dependency tracking is dynamic: an effect only re-runs for values
// it read on its LAST run, and dependencies are recollected each run.
// ---------------------------------------------------------------------------
describe('effect — dynamic dependency tracking', () => {
  it('does NOT re-run for a signal it never read', () => {
    const a = signal(1)
    const b = signal(1)
    const spy = vi.fn(() => a.get())
    effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)
    b.set(99) // b was never read by the effect
    expect(spy).toHaveBeenCalledTimes(1)
    a.set(2)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('recollects dependencies each run — a branch it stops reading stops triggering it', () => {
    const useA = signal(true)
    const a = signal('a')
    const b = signal('b')
    const seen = []
    effect(() => seen.push(useA.get() ? a.get() : b.get()))
    expect(seen).toEqual(['a']) // deps: useA, a

    b.set('b2') // b is not a dep yet → no re-run
    expect(seen).toEqual(['a'])

    useA.set(false) // re-runs; now deps become useA, b
    expect(seen).toEqual(['a', 'b2'])

    a.set('a2') // a is no longer a dep → no re-run
    expect(seen).toEqual(['a', 'b2'])

    b.set('b3') // b is a dep now → re-run
    expect(seen).toEqual(['a', 'b2', 'b3'])
  })
})

// ---------------------------------------------------------------------------
// Layer 2 — Object.is short-circuit: equal writes notify nobody, and NaN/±0
// are handled by Object.is rather than ===.
// ---------------------------------------------------------------------------
describe('equality short-circuit', () => {
  it('setting an Object.is-equal value does not re-run effects', () => {
    const n = signal(5)
    const spy = vi.fn(() => n.get())
    effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)

    n.set(5) // same value → no notify
    expect(spy).toHaveBeenCalledTimes(1)

    n.set(Number.NaN)
    expect(spy).toHaveBeenCalledTimes(2)
    n.set(Number.NaN) // Object.is(NaN, NaN) === true → no notify
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('distinguishes +0 and -0 (Object.is, not ===)', () => {
    const n = signal(0) // +0
    const spy = vi.fn(() => n.get())
    effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)

    n.set(-0) // Object.is(+0, -0) === false → DOES notify
    expect(spy).toHaveBeenCalledTimes(2)
    n.set(-0) // now equal → no notify
    expect(spy).toHaveBeenCalledTimes(2)
  })
})

// ---------------------------------------------------------------------------
// Layer 7 — dispose stops all future re-runs.
// ---------------------------------------------------------------------------
describe('dispose', () => {
  it('stops future re-runs (spy count freezes)', () => {
    const n = signal(0)
    const spy = vi.fn(() => n.get())
    const dispose = effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)
    n.set(1)
    expect(spy).toHaveBeenCalledTimes(2)
    dispose()
    n.set(2)
    n.set(3)
    expect(spy).toHaveBeenCalledTimes(2) // no more re-runs
  })

  it('stops re-runs mid-stream (observed values freeze at dispose)', () => {
    const n = signal(0)
    const seen = []
    const dispose = effect(() => seen.push(n.get()))
    n.set(1)
    dispose()
    n.set(2)
    n.set(3)
    expect(seen).toEqual([0, 1])
  })
})

// ---------------------------------------------------------------------------
// Layer 5 — Determinism & isolation: no current-observer state leaks between
// independent graphs, and stray external reads don't schedule extra runs.
// ---------------------------------------------------------------------------
describe('determinism & isolation', () => {
  it('independent graphs do not interfere (no current-observer leak)', () => {
    const a = signal(0)
    const b = signal(0)
    const seenA = []
    const seenB = []
    effect(() => seenA.push(a.get()))
    effect(() => seenB.push(b.get()))

    a.set(1)
    expect(seenA).toEqual([0, 1])
    expect(seenB).toEqual([0]) // b's effect untouched

    b.set(1)
    expect(seenA).toEqual([0, 1]) // a's effect untouched
    expect(seenB).toEqual([0, 1])
  })

  it('stray reads outside any observer do not cause extra effect runs', () => {
    const s = signal(1)
    const c = computed(() => s.get() * 2)
    const seen = []
    effect(() => seen.push(c.get()))
    // Reading outside an effect/computed registers no dependency.
    c.get()
    c.get()
    s.get()
    s.set(2)
    expect(seen).toEqual([2, 4]) // exactly one immediate run + one on change
  })
})
