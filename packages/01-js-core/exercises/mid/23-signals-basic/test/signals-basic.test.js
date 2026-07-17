import { describe, expect, it, vi } from 'vitest'
import { computed, effect, signal } from '../src/index.js'

describe('signals-basic — normal cases', () => {
  it('signal exposes get() and set()', () => {
    const count = signal(0)
    expect(count.get()).toBe(0)
    count.set(5)
    expect(count.get()).toBe(5)
  })

  it('set accepts an updater function', () => {
    const count = signal(10)
    count.set((prev) => prev + 1)
    expect(count.get()).toBe(11)
  })

  it('computed derives from a signal', () => {
    const n = signal(3)
    const doubled = computed(() => n.get() * 2)
    expect(doubled.get()).toBe(6)
    n.set(4)
    expect(doubled.get()).toBe(8)
  })

  it('effect runs once immediately', () => {
    const spy = vi.fn()
    effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('effect re-runs when a signal it read changes', () => {
    const n = signal(1)
    const seen = []
    effect(() => seen.push(n.get()))
    expect(seen).toEqual([1])
    n.set(2)
    n.set(3)
    expect(seen).toEqual([1, 2, 3])
  })

  it('effect returns a dispose() that stops future re-runs', () => {
    const n = signal(0)
    const spy = vi.fn(() => n.get())
    const dispose = effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)
    n.set(1)
    expect(spy).toHaveBeenCalledTimes(2)
    dispose()
    n.set(2)
    expect(spy).toHaveBeenCalledTimes(2) // no more re-runs
  })
})

describe('signals-basic — edge cases', () => {
  it('effect runs once immediately then re-runs on dep change', () => {
    const a = signal('x')
    const seen = []
    effect(() => seen.push(a.get()))
    expect(seen).toEqual(['x']) // immediate
    a.set('y')
    expect(seen).toEqual(['x', 'y']) // dep change
  })

  it('does NOT re-run an effect for an unrelated signal', () => {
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

  it('computed reflects updated dependencies', () => {
    const price = signal(100)
    const withTax = computed(() => price.get() * 1.1)
    expect(withTax.get()).toBeCloseTo(110)
    price.set(200)
    expect(withTax.get()).toBeCloseTo(220)
  })

  it('supports computed-of-computed', () => {
    const a = signal(2)
    const b = computed(() => a.get() + 1) // 3
    const c = computed(() => b.get() * 10) // 30
    expect(c.get()).toBe(30)
    a.set(3)
    expect(c.get()).toBe(40)
  })

  it('dispose stops the effect from re-running', () => {
    const n = signal(0)
    const seen = []
    const dispose = effect(() => seen.push(n.get()))
    n.set(1)
    dispose()
    n.set(2)
    n.set(3)
    expect(seen).toEqual([0, 1])
  })

  it('Object.is equality short-circuits notification', () => {
    const n = signal(5)
    const spy = vi.fn(() => n.get())
    effect(spy)
    expect(spy).toHaveBeenCalledTimes(1)
    n.set(5) // same value → no notify
    expect(spy).toHaveBeenCalledTimes(1)
    n.set(NaN)
    expect(spy).toHaveBeenCalledTimes(2)
    n.set(NaN) // NaN is Object.is-equal to NaN → no notify
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('supports multiple effects on one signal', () => {
    const n = signal(0)
    const a = []
    const b = []
    effect(() => a.push(n.get()))
    effect(() => b.push(n.get()))
    n.set(1)
    expect(a).toEqual([0, 1])
    expect(b).toEqual([0, 1])
  })

  it('an effect reading two signals re-runs when EITHER changes', () => {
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
})
