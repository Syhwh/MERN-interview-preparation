import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { sum, sumDeep, sumSafe, sumTail } from '../src/index.js'

describe('sum (linear, non-tail recursion)', () => {
  describe('correctness', () => {
    it('adds a flat array of numbers', () => {
      expect(sum([1, 2, 3, 4])).toBe(10)
      expect(sum([10, 20, 30])).toBe(60)
    })
    it('handles a single element and negatives/decimals', () => {
      expect(sum([7])).toBe(7)
      expect(sum([-1, -2, -3])).toBe(-6)
      expect(sum([1.5, 2.5, -4])).toBe(0)
    })
    it('empty array is 0', () => {
      expect(sum([])).toBe(0)
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, 2, 3, 4])
      expect(sum(input)).toBe(10)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sum, [5, 8, 13, 21, 34])
    })
  })
})

describe('sumTail (tail recursion with accumulator)', () => {
  describe('correctness', () => {
    it('adds a flat array of numbers', () => {
      expect(sumTail([1, 2, 3, 4])).toBe(10)
      expect(sumTail([10, 20, 30])).toBe(60)
    })
    it('accepts an explicit starting accumulator', () => {
      expect(sumTail([1, 2, 3], 100)).toBe(106)
      expect(sumTail([], 42)).toBe(42)
    })
    it('handles single element, negatives, and empty', () => {
      expect(sumTail([7])).toBe(7)
      expect(sumTail([5, -8, 3])).toBe(0)
      expect(sumTail([])).toBe(0)
    })
    it('agrees with sum on the same input', () => {
      const arr = [5, 8, 13, 21, 34]
      expect(sumTail(arr)).toBe(sum(arr))
      expect(sumTail(arr)).toBe(81)
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, 2, 3])
      expect(sumTail(input)).toBe(6)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sumTail, [1, 2, 3, 4])
    })
  })
})

describe('sumDeep (tree recursion)', () => {
  describe('correctness', () => {
    it('adds numbers across nesting (past one level)', () => {
      expect(sumDeep([1, [2, [3, 4]], 5])).toBe(15)
      expect(sumDeep([[1, 2], [3, [4, [5]]]])).toBe(15)
      expect(sumDeep([1, [2, [3, [4, [5]]]]])).toBe(15)
    })
    it('single element, negatives, and empties', () => {
      expect(sumDeep([7])).toBe(7)
      expect(sumDeep([-1, [-2, [-3]]])).toBe(-6)
      expect(sumDeep([])).toBe(0)
      expect(sumDeep([[], [[]], [[[]]]])).toBe(0)
    })
  })

  describe('defined behavior for tricky values', () => {
    it('skips non-number leaves (string, boolean, null, undefined, object)', () => {
      expect(sumDeep([1, 'a', null, [2, undefined, [3]], true, { v: 9 }])).toBe(6)
    })
    it('does NOT coerce numeric strings', () => {
      expect(sumDeep(['1', 2, '3'])).toBe(2)
    })
    it('does NOT recurse into plain objects', () => {
      expect(sumDeep([1, { value: 100 }, [2]])).toBe(3)
    })
    it('skips array holes', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(sumDeep([1, , 3])).toBe(4)
    })
    it('skips NaN (which would otherwise poison the total)', () => {
      expect(sumDeep([1, Number.NaN, [2, Number.NaN, [3]]])).toBe(6)
    })
    it('SUMS ±Infinity (only NaN is filtered — unlike exercise 10 deepSum)', () => {
      expect(sumDeep([Number.POSITIVE_INFINITY, 1])).toBe(Number.POSITIVE_INFINITY)
      expect(sumDeep([Number.NEGATIVE_INFINITY, 2])).toBe(Number.NEGATIVE_INFINITY)
    })
  })

  describe('purity, determinism & depth', () => {
    it('does not mutate a frozen nested input', () => {
      const input = deepFreeze([1, [2, [3]], 4])
      expect(sumDeep(input)).toBe(10)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sumDeep, [1, [2, [3, 4]], 5])
    })
    it('recurses correctly through a structure nested 1000 levels deep', () => {
      // Build [1, [1, [1, ... ]]] 1000 deep — a shallow "one level only" walk sums far
      // too little. Depth 1000 is safe for tree recursion (branching factor 1).
      let node = [1]
      for (let i = 0; i < 999; i++) node = [1, node]
      expect(sumDeep(node)).toBe(1000)
    })
  })
})

describe('sumSafe (stack-safe)', () => {
  describe('correctness', () => {
    it('adds a flat array of numbers', () => {
      expect(sumSafe([1, 2, 3, 4])).toBe(10)
      expect(sumSafe([10, 20, 30])).toBe(60)
    })
    it('single element, negatives, and empty', () => {
      expect(sumSafe([7])).toBe(7)
      expect(sumSafe([-10, 4, 6])).toBe(0)
      expect(sumSafe([])).toBe(0)
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, 2, 3, 4])
      expect(sumSafe(input)).toBe(10)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sumSafe, [1, 2, 3, 4])
    })
  })

  describe('stack safety (the whole point)', () => {
    // Naive head+sum(rest) recursion requests one frame per element and overflows at
    // ~10^4-10^5. A trampoline or chunked recursion keeps stack depth bounded, so these
    // large inputs are only feasible WITH the required technique — the CI-safe gate.
    it('sums 200 000 elements without a stack overflow', () => {
      const big = new Array(200_000).fill(1)
      expect(sumSafe(big)).toBe(200_000)
    })
    it('stays correct on 100 000 varied values', () => {
      // 0 + 1 + ... + 99999 = 4999950000
      const big = Array.from({ length: 100_000 }, (_, i) => i)
      expect(sumSafe(big)).toBe(4_999_950_000)
    })
  })
})
