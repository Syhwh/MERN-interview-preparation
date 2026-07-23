import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { countDeep, countOccurrences, maxDepth } from '../src/index.js'

// ---------------------------------------------------------------------------
// countDeep
// ---------------------------------------------------------------------------
describe('countDeep', () => {
  describe('correctness', () => {
    it('counts matching leaves across nested arrays', () => {
      expect(countDeep([1, [2, [3, 4]], 5], (x) => x > 2)).toBe(3)
      expect(countDeep([1, 2, 3, 4], (x) => x % 2 === 0)).toBe(2)
    })

    it('walks mixed arrays and objects, testing only leaves', () => {
      const data = { a: 1, b: { c: 2, d: [3, 4] }, e: [{ f: 5 }] }
      expect(countDeep(data, Number.isInteger)).toBe(5)
      // Containers themselves are never handed to the predicate.
      expect(countDeep(data, (x) => typeof x === 'object')).toBe(0)
    })

    it('recurses to any depth, not just one level', () => {
      expect(countDeep([1, [2, [3, [4, [5, [6]]]]]], (x) => x > 0)).toBe(6)
    })

    it('on a flat (leaf) input tests the value itself', () => {
      expect(countDeep(7, (x) => x === 7)).toBe(1)
      expect(countDeep(7, (x) => x === 8)).toBe(0)
    })
  })

  describe('defined behavior for tricky leaves', () => {
    it('empty containers count nothing', () => {
      expect(countDeep([], () => true)).toBe(0)
      expect(countDeep({}, () => true)).toBe(0)
      expect(countDeep([[], [{}]], () => true)).toBe(0)
    })

    it('null is a leaf: only counted when matched, never traversed', () => {
      expect(countDeep([null, 1, [null]], (x) => x === null)).toBe(2)
    })

    it('functions are leaves and are passed to the predicate', () => {
      const fn = () => {}
      expect(countDeep([fn, 1, [fn]], (x) => typeof x === 'function')).toBe(2)
    })

    it('class instances (Date, Map) are leaves, not traversed', () => {
      const d = new Date()
      const m = new Map([['k', 'v']])
      // A Date reaches the predicate as a leaf value...
      expect(countDeep([d, m], (x) => x instanceof Date)).toBe(1)
      // ...but the Map is NOT walked into, so its entry value is invisible.
      expect(countDeep([m], (x) => x === 'v')).toBe(0)
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen structure', () => {
      const input = deepFreeze([1, { a: 2, b: [3, 4] }, 5])
      expect(countDeep(input, Number.isInteger)).toBe(5)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      const input = deepFreeze([1, [2, [3, 4]], 5])
      expectDeterministic(countDeep, input, (x) => x > 1)
    })
  })
})

// ---------------------------------------------------------------------------
// countOccurrences
// ---------------------------------------------------------------------------
describe('countOccurrences', () => {
  describe('correctness', () => {
    it('counts a target at any depth', () => {
      expect(countOccurrences([1, [1, { x: 1, y: 2 }]], 1)).toBe(3)
      expect(countOccurrences({ a: 'z', b: ['z', ['z']] }, 'z')).toBe(3)
      expect(countOccurrences([1, 2, 3], 9)).toBe(0)
    })
  })

  describe('SameValueZero equality', () => {
    it('matches NaN with NaN (=== would miss it)', () => {
      expect(countOccurrences([Number.NaN, [Number.NaN, 0]], Number.NaN)).toBe(2)
    })

    it('collapses +0 and -0 together', () => {
      expect(countOccurrences([0, [-0]], 0)).toBe(2)
      expect(countOccurrences([0, [-0]], -0)).toBe(2)
    })

    it('matches null leaves without traversing them', () => {
      expect(countOccurrences([null, [null, 1]], null)).toBe(2)
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen structure', () => {
      const input = deepFreeze([1, [1, { x: 1 }]])
      expect(countOccurrences(input, 1)).toBe(3)
    })
  })
})

// ---------------------------------------------------------------------------
// maxDepth
// ---------------------------------------------------------------------------
describe('maxDepth', () => {
  describe('correctness', () => {
    it('measures nesting for arrays and objects', () => {
      expect(maxDepth([1, 2, 3])).toBe(1)
      expect(maxDepth([1, [2, [3, 4]]])).toBe(3)
      expect(maxDepth([1, [2, [3, [4]]]])).toBe(4)
      expect(maxDepth({ a: { b: { c: 1 } } })).toBe(3)
    })

    it('picks the deepest branch across mixed arrays and objects', () => {
      expect(maxDepth({ a: 1, b: [2, { c: 3 }] })).toBe(3)
      // A shallow sibling must not mask a deep one.
      expect(maxDepth({ shallow: 1, deep: [[[[9]]]] })).toBe(5)
    })
  })

  describe('defined behavior', () => {
    it('an empty container has depth 1', () => {
      expect(maxDepth([])).toBe(1)
      expect(maxDepth({})).toBe(1)
    })

    it('a flat (non-container) input has depth 0', () => {
      expect(maxDepth(42)).toBe(0)
      expect(maxDepth('hello')).toBe(0)
      expect(maxDepth(null)).toBe(0)
    })

    it('null is a leaf, so a nested null still adds depth via its container', () => {
      expect(maxDepth([null, [null]])).toBe(2)
    })

    it('class instances are leaves (depth reflects the container only)', () => {
      expect(maxDepth([new Date(), new Map([['k', 'v']])])).toBe(1)
    })
  })

  describe('purity & quality', () => {
    it('does not mutate a frozen structure and is deterministic', () => {
      const input = deepFreeze([1, [2, [3, 4]]])
      expect(maxDepth(input)).toBe(3)
      expectDeterministic(maxDepth, input)
    })
  })

  describe('large inputs (pinned)', () => {
    it('handles a node wider than the argument-spread limit', () => {
      // `Math.max(0, ...childDepths)` passes each child's depth as a separate
      // argument and blows up past ~125k — reported as "Maximum call stack
      // size exceeded" even though the nesting is only two levels deep. The
      // same hazard mid/06 and mid/10 gate against.
      const wide = Array.from({ length: 200_000 }, (_, i) => i)
      expect(maxDepth([wide])).toBe(2)
    })

    it('a deep branch hiding behind the wide node is still found', () => {
      const wide = Array.from({ length: 200_000 }, (_, i) => i)
      expect(maxDepth({ wide, deep: [[[9]]] })).toBe(4)
    })
  })
})
