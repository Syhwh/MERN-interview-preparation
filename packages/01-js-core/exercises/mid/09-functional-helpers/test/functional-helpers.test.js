import { describe, expect, it, vi } from 'vitest'
import { compose, memoizeSimple, negate, pipe, tap } from '../src/index.js'

const inc = (n) => n + 1
const double = (n) => n * 2

describe('functional-helpers — normal cases', () => {
  it('pipe applies functions left to right', () => {
    const clean = pipe(
      (s) => s.trim(),
      (s) => s.toLowerCase(),
      (s) => s.replace(/\s+/g, '-'),
    )
    expect(clean('  Hello World  ')).toBe('hello-world')
  })

  it('pipe threads a numeric result through the chain', () => {
    expect(pipe(inc, double)(5)).toBe(12) // (5+1)*2
  })

  it('pipe forwards all initial arguments to the first function', () => {
    expect(pipe((a, b) => a + b, double)(3, 4)).toBe(14) // (3+4)*2
  })

  it('compose applies functions right to left', () => {
    expect(compose(inc, double)(5)).toBe(11) // (5*2)+1
  })

  it('memoizeSimple caches per distinct key', () => {
    const fn = vi.fn((n) => n * n)
    const square = memoizeSimple(fn)
    expect(square(4)).toBe(16)
    expect(square(4)).toBe(16)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(square(5)).toBe(25)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('negate flips a predicate', () => {
    const isEven = (n) => n % 2 === 0
    expect(negate(isEven)(3)).toBe(true)
    expect(negate(isEven)(4)).toBe(false)
  })

  it('tap runs the side effect and returns the input', () => {
    const spy = vi.fn()
    const result = tap(spy)(42)
    expect(result).toBe(42)
    expect(spy).toHaveBeenCalledWith(42)
  })
})

describe('functional-helpers — edge cases', () => {
  it('empty pipe is the identity function', () => {
    expect(pipe()(99)).toBe(99)
    const obj = { a: 1 }
    expect(pipe()(obj)).toBe(obj)
  })

  it('empty compose is the identity function', () => {
    expect(compose()(99)).toBe(99)
  })

  it('single-function pipe/compose just applies that function', () => {
    expect(pipe(inc)(1)).toBe(2)
    expect(compose(double)(3)).toBe(6)
  })

  it('memoizeSimple distinguishes different keys', () => {
    const fn = vi.fn((n) => n + 1)
    const memo = memoizeSimple(fn)
    expect(memo(0)).toBe(1)
    expect(memo(1)).toBe(2)
    expect(memo(2)).toBe(3)
    expect(fn).toHaveBeenCalledTimes(3)
    memo(0)
    memo(1)
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('negate coerces a truthy/falsy result to a real boolean', () => {
    const truthy = () => 'yes'
    const falsy = () => 0
    expect(negate(truthy)()).toBe(false)
    expect(negate(falsy)()).toBe(true)
  })

  it('tap returns its input even when fn returns something else', () => {
    const result = tap(() => 'ignored')('kept')
    expect(result).toBe('kept')
  })
})
