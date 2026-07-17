import { describe, expect, it, vi } from 'vitest'
import { createCounter, createToggle, once } from '../src/index.js'

describe('closures-and-factories — normal cases', () => {
  it('createCounter increments and decrements by step', () => {
    const c = createCounter(10, 5)
    expect(c.inc()).toBe(15)
    expect(c.inc()).toBe(20)
    expect(c.dec()).toBe(15)
    expect(c.value()).toBe(15)
  })

  it('createCounter defaults to start 0, step 1', () => {
    const c = createCounter()
    expect(c.inc()).toBe(1)
    expect(c.inc()).toBe(2)
    expect(c.dec()).toBe(1)
  })

  it('once runs the function a single time', () => {
    const fn = vi.fn(() => 'ready')
    const wrapped = once(fn)
    expect(wrapped()).toBe('ready')
    expect(wrapped()).toBe('ready')
    expect(wrapped()).toBe('ready')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('once forwards args and this on the first call', () => {
    const wrapped = once(function (a, b) {
      return a + b + this.base
    })
    const result = wrapped.call({ base: 100 }, 2, 3)
    expect(result).toBe(105)
  })

  it('createToggle flips and reports state', () => {
    const t = createToggle()
    expect(t.value()).toBe(false)
    expect(t.toggle()).toBe(true)
    expect(t.toggle()).toBe(false)
  })

  it('createToggle honors the initial value', () => {
    const t = createToggle(true)
    expect(t.value()).toBe(true)
    expect(t.toggle()).toBe(false)
  })
})

describe('closures-and-factories — edge cases', () => {
  it('counter instances do not share state', () => {
    const a = createCounter()
    const b = createCounter()
    a.inc()
    a.inc()
    expect(a.value()).toBe(2)
    expect(b.value()).toBe(0)
  })

  it('reset returns to a non-zero start', () => {
    const c = createCounter(7, 2)
    c.inc()
    c.inc()
    expect(c.value()).toBe(11)
    expect(c.reset()).toBe(7)
    expect(c.value()).toBe(7)
  })

  it('once caches an undefined first result and ignores later args', () => {
    const fn = vi.fn((x) => x)
    const wrapped = once(fn)
    expect(wrapped(undefined)).toBeUndefined()
    expect(wrapped('later')).toBeUndefined()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('toggle instances do not share state', () => {
    const a = createToggle()
    const b = createToggle()
    a.toggle()
    expect(a.value()).toBe(true)
    expect(b.value()).toBe(false)
  })

  it('set coerces truthy/falsy values to booleans', () => {
    const t = createToggle()
    expect(t.set(1)).toBe(true)
    expect(t.value()).toBe(true)
    expect(t.set('')).toBe(false)
    expect(t.set('anything')).toBe(true)
    expect(t.set(0)).toBe(false)
  })
})
