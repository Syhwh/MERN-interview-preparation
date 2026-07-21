import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import {
  dedupe,
  difference,
  intersection,
  isSubset,
  symmetricDifference,
  union,
} from '../src/index.js'

describe('union', () => {
  describe('correctness', () => {
    it('combines and de-duplicates, a-order then b-only', () => {
      expect(union([1, 2, 2], [2, 3])).toEqual([1, 2, 3])
      expect(union([3, 1], [1, 2, 4])).toEqual([3, 1, 2, 4])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('handles empty inputs', () => {
      expect(union([], [])).toEqual([])
      expect(union([1, 2], [])).toEqual([1, 2])
      expect(union([], [1, 2])).toEqual([1, 2])
    })

    it('accepts Sets and arrays interchangeably', () => {
      expect(union([1, 2], new Set([2, 3]))).toEqual([1, 2, 3])
      expect(union(new Set([1, 2]), [2, 3])).toEqual([1, 2, 3])
    })

    it('treats +0 and -0 as the same member (SameValueZero)', () => {
      expect(union([0], [-0])).toEqual([0])
    })

    it('de-duplicates NaN against NaN', () => {
      expect(union([Number.NaN], [Number.NaN])).toEqual([Number.NaN])
    })
  })
})

describe('intersection', () => {
  describe('correctness', () => {
    it('keeps shared elements in a-order', () => {
      expect(intersection([1, 2, 3], [2, 3, 4])).toEqual([2, 3])
      expect(intersection([4, 3, 2, 1], [1, 3])).toEqual([3, 1])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty on either side is empty', () => {
      expect(intersection([], [1, 2])).toEqual([])
      expect(intersection([1, 2], [])).toEqual([])
    })

    it('de-duplicates within the result', () => {
      expect(intersection([2, 2, 3], [2, 3])).toEqual([2, 3])
    })

    it('accepts Sets and arrays interchangeably', () => {
      expect(intersection(new Set([1, 2, 3]), [2])).toEqual([2])
      expect(intersection([1, 2, 3], new Set([2]))).toEqual([2])
    })
  })
})

describe('difference', () => {
  describe('correctness', () => {
    it('keeps a-only elements in a-order', () => {
      expect(difference([1, 2, 3], [2])).toEqual([1, 3])
      expect(difference([5, 4, 3], [4])).toEqual([5, 3])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty a is empty; empty b is a de-duped', () => {
      expect(difference([], [1])).toEqual([])
      expect(difference([1, 1, 2], [])).toEqual([1, 2])
    })

    it('de-duplicates within the result', () => {
      expect(difference([1, 1, 4], [4])).toEqual([1])
    })

    it('accepts Sets and arrays interchangeably', () => {
      expect(difference(new Set([1, 2, 3]), [2])).toEqual([1, 3])
      expect(difference([1, 2, 3], new Set([2]))).toEqual([1, 3])
    })
  })
})

describe('symmetricDifference', () => {
  describe('correctness', () => {
    it('is a-only (a-order) then b-only (b-order)', () => {
      expect(symmetricDifference([1, 2, 3], [3, 4, 5])).toEqual([1, 2, 4, 5])
      expect(symmetricDifference([1, 2], [2, 3])).toEqual([1, 3])
    })

    it('is empty for equal sets', () => {
      expect(symmetricDifference([1, 2, 3], [3, 2, 1])).toEqual([])
      expect(symmetricDifference([], [])).toEqual([])
    })

    it('accepts Sets and arrays interchangeably', () => {
      expect(symmetricDifference(new Set([1, 2]), [2, 3])).toEqual([1, 3])
      expect(symmetricDifference([1, 2], new Set([2, 3]))).toEqual([1, 3])
    })
  })
})

describe('isSubset', () => {
  describe('correctness', () => {
    it('reports containment', () => {
      expect(isSubset([1, 2], [1, 2, 3])).toBe(true)
      expect(isSubset([1, 4], [1, 2, 3])).toBe(false)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('the empty set is a subset of anything', () => {
      expect(isSubset([], [1, 2, 3])).toBe(true)
      expect(isSubset([], [])).toBe(true)
    })

    it('accepts Sets and arrays interchangeably', () => {
      expect(isSubset(new Set([1]), [1, 2])).toBe(true)
      expect(isSubset([1], new Set([1, 2]))).toBe(true)
    })

    it('does not confuse duplicate occurrences with distinct members', () => {
      expect(isSubset([1, 1], [1])).toBe(true)
    })
  })
})

describe('dedupe', () => {
  describe('correctness', () => {
    it('removes duplicates in first-seen order', () => {
      expect(dedupe([3, 1, 3, 2, 1])).toEqual([3, 1, 2])
      expect(dedupe([1, 2, 3])).toEqual([1, 2, 3])
    })

    it('empty input is empty', () => {
      expect(dedupe([])).toEqual([])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('treats NaN as equal to NaN (SameValueZero)', () => {
      expect(dedupe([1, Number.NaN, Number.NaN, 1])).toEqual([1, Number.NaN])
    })

    it('treats +0 and -0 as the same member', () => {
      expect(dedupe([0, -0])).toHaveLength(1)
    })
  })
})

describe('cross-cutting: object identity (all operations)', () => {
  it('keeps structurally-equal-but-distinct objects distinct (reference identity)', () => {
    const a = { v: 1 }
    const b = { v: 1 }
    expect(dedupe([a, b, a])).toEqual([a, b])
    expect(intersection([a, b], [a])).toEqual([a])
    expect(difference([a, b], [a])).toEqual([b])
    expect(union([a], [b])).toEqual([a, b])
    expect(symmetricDifference([a], [b])).toEqual([a, b])
    expect(isSubset([a], [a, b])).toBe(true)
    expect(isSubset([a], [b])).toBe(false)
  })
})

describe('cross-cutting: SameValueZero (all membership operations)', () => {
  it('handles NaN and signed zero consistently', () => {
    const left = [Number.NaN, +0]
    const right = new Set([Number.NaN, -0])
    expect(intersection(left, right)).toEqual([Number.NaN, 0])
    expect(difference([...left, 1], right)).toEqual([1])
    expect(symmetricDifference(left, right)).toEqual([])
    expect(isSubset(left, right)).toBe(true)
  })
})

describe('cross-cutting: purity (inputs are never mutated)', () => {
  it('operations run on frozen inputs and return new arrays', () => {
    const a = deepFreeze([1, 2, 2, 3])
    const b = deepFreeze([2, 3, 4])
    expect(union(a, b)).toEqual([1, 2, 3, 4])
    expect(intersection(a, b)).toEqual([2, 3])
    expect(difference(a, b)).toEqual([1])
    expect(symmetricDifference(a, b)).toEqual([1, 4])
    expect(dedupe(a)).toEqual([1, 2, 3])
    // inputs unchanged
    expect(a).toEqual([1, 2, 2, 3])
    expect(b).toEqual([2, 3, 4])
  })

  it('the returned array is not the same reference as any input', () => {
    const a = [1, 2, 3]
    expect(dedupe(a)).not.toBe(a)
    expect(union(a, [])).not.toBe(a)
  })

  it('does not mutate Set inputs', () => {
    const a = new Set([1, 2, 3])
    const b = new Set([2, 4])
    const beforeA = [...a]
    const beforeB = [...b]
    union(a, b)
    intersection(a, b)
    difference(a, b)
    symmetricDifference(a, b)
    isSubset(a, b)
    expect([...a]).toEqual(beforeA)
    expect([...b]).toEqual(beforeB)
  })
})

describe('cross-cutting: determinism', () => {
  it('repeated calls agree', () => {
    expectDeterministic(union, [1, 2, 2], [2, 3])
    expectDeterministic(intersection, [1, 2, 3], [2, 3])
    expectDeterministic(difference, [1, 2, 3], [2])
    expectDeterministic(symmetricDifference, [1, 2], [2, 3])
    expectDeterministic(dedupe, [1, 1, 2, 3, 3])
  })
})

describe('cross-cutting: complexity (CI-safe perf gate)', () => {
  // O(1) Set membership finishes instantly; a nested-loop O(n·m)/O(n²) solution
  // (Array.prototype.includes inside a loop) makes ~10^10 comparisons and times out.
  const N = 100_000
  const first = Array.from({ length: N }, (_, i) => i)
  const second = Array.from({ length: N }, (_, i) => i + N / 2) // 50% overlap

  it('union of two large arrays is linear', () => {
    expect(union(first, second)).toHaveLength(N + N / 2)
  })

  it('intersection of two large arrays is linear', () => {
    expect(intersection(first, second)).toHaveLength(N / 2)
  })

  it('difference of two large arrays is linear', () => {
    expect(difference(first, second)).toHaveLength(N / 2)
  })

  it('symmetric difference of two large arrays is linear', () => {
    expect(symmetricDifference(first, second)).toHaveLength(N)
  })

  it('isSubset over a large superset is linear', () => {
    expect(isSubset(first, first)).toBe(true)
    expect(isSubset(second, first)).toBe(false)
  })

  it('dedupe of a large duplicated array is linear', () => {
    const withDupes = [...first, ...first]
    expect(dedupe(withDupes)).toHaveLength(N)
  })
})
