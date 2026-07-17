import { describe, expect, it } from 'vitest'
import {
  factorial,
  factorialTail,
  factorialTrampoline,
} from '../src/index.js'

describe('recursion-factorial — normal cases', () => {
  it('factorial computes n! as a BigInt', () => {
    expect(factorial(5)).toBe(120n)
    expect(factorial(6)).toBe(720n)
    expect(factorial(10)).toBe(3628800n)
  })

  it('factorialTail computes n! as a BigInt', () => {
    expect(factorialTail(5)).toBe(120n)
    expect(factorialTail(6)).toBe(720n)
    expect(factorialTail(10)).toBe(3628800n)
  })

  it('factorialTrampoline computes n! as a BigInt', () => {
    expect(factorialTrampoline(5)).toBe(120n)
    expect(factorialTrampoline(6)).toBe(720n)
    expect(factorialTrampoline(10)).toBe(3628800n)
  })

  it('all three agree with each other', () => {
    for (const n of [0, 1, 3, 12, 25]) {
      const a = factorial(n)
      expect(factorialTail(n)).toBe(a)
      expect(factorialTrampoline(n)).toBe(a)
    }
  })

  it('stays exact past 20! (where a Number would round)', () => {
    // 21! overflows Number.MAX_SAFE_INTEGER; BigInt keeps every digit.
    expect(factorial(21)).toBe(51090942171709440000n)
    expect(factorialTail(21)).toBe(51090942171709440000n)
  })
})

describe('recursion-factorial — edge cases', () => {
  it('0! and 1! are 1n for all three', () => {
    expect(factorial(0)).toBe(1n)
    expect(factorial(1)).toBe(1n)
    expect(factorialTail(0)).toBe(1n)
    expect(factorialTail(1)).toBe(1n)
    expect(factorialTrampoline(0)).toBe(1n)
    expect(factorialTrampoline(1)).toBe(1n)
  })

  it('rejects negatives, non-integers, and non-numbers with RangeError', () => {
    for (const fn of [factorial, factorialTail, factorialTrampoline]) {
      expect(() => fn(-1)).toThrow(RangeError)
      expect(() => fn(2.5)).toThrow(RangeError)
      expect(() => fn(Number.NaN)).toThrow(RangeError)
      expect(() => fn('5')).toThrow(RangeError)
    }
  })

  it('factorialTrampoline handles very large n without a stack overflow', () => {
    // The naive recursion would blow the call stack well before 50000.
    const result = factorialTrampoline(50000)
    expect(typeof result).toBe('bigint')

    // 50000! ends in exactly 12499 zeros (sum of floor(50000 / 5^k)), so it is
    // divisible by 10^12499 but not 10^12500 — an exact fingerprint of correctness.
    expect(result % 10n ** 12499n).toBe(0n)
    expect(result % 10n ** 12500n).not.toBe(0n)

    // It must be genuinely huge, not a truncated/overflowed number.
    expect(String(result).length).toBeGreaterThan(200000)
  })
})
