import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { deepSum, factorial, fib, flattenTree, power } from '../src/index.js'

describe('factorial', () => {
  describe('correctness', () => {
    it('base cases', () => {
      expect(factorial(0)).toBe(1)
      expect(factorial(1)).toBe(1)
    })
    it('small positive numbers', () => {
      expect(factorial(2)).toBe(2)
      expect(factorial(3)).toBe(6)
      expect(factorial(4)).toBe(24)
      expect(factorial(5)).toBe(120)
    })
    it('larger value (exact within Number precision)', () => {
      expect(factorial(10)).toBe(3628800)
      expect(factorial(18)).toBe(6402373705728000) // last exact factorial in a Number
    })
  })

  describe('input validation', () => {
    it('throws RangeError on a negative number', () => {
      expect(() => factorial(-1)).toThrow(RangeError)
      expect(() => factorial(-5)).toThrow(RangeError)
    })
    it('throws RangeError on a non-integer', () => {
      expect(() => factorial(2.5)).toThrow(RangeError)
      expect(() => factorial(0.1)).toThrow(RangeError)
    })
    it('throws RangeError on non-finite integer candidates', () => {
      expect(() => factorial(Number.NaN)).toThrow(RangeError)
      expect(() => factorial(Number.POSITIVE_INFINITY)).toThrow(RangeError)
      expect(() => factorial(Number.NEGATIVE_INFINITY)).toThrow(RangeError)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(factorial, 6)
    })
  })
})

describe('fib', () => {
  describe('correctness', () => {
    it('base cases', () => {
      expect(fib(0)).toBe(0)
      expect(fib(1)).toBe(1)
    })
    it('several consecutive sequence values (catches off-by-one)', () => {
      // fib(2..10): each is the sum of the previous two
      expect([2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => fib(n))).toEqual([
        1, 2, 3, 5, 8, 13, 21, 34, 55,
      ])
    })
    it('larger value stays exact', () => {
      expect(fib(50)).toBe(12586269025)
      expect(fib(78)).toBe(8944394323791464) // last exact Fibonacci in a Number
    })
  })

  describe('input validation', () => {
    it('throws RangeError on a negative number', () => {
      expect(() => fib(-1)).toThrow(RangeError)
    })
    it('throws RangeError on a non-integer', () => {
      expect(() => fib(3.5)).toThrow(RangeError)
    })
    it('throws RangeError on non-finite integer candidates', () => {
      expect(() => fib(Number.NaN)).toThrow(RangeError)
      expect(() => fib(Number.POSITIVE_INFINITY)).toThrow(RangeError)
      expect(() => fib(Number.NEGATIVE_INFINITY)).toThrow(RangeError)
    })
  })

  describe('robustness', () => {
    // A memo exposed as a public parameter (e.g. `fib(n, cache = new Map())`) leaks
    // internal state into the signature and breaks under the common `.map(fib)` idiom,
    // which passes the array index as the second argument. A senior answer keeps the
    // cache in a closure/private helper, so extra positional args are ignored.
    it('ignores extra positional arguments', () => {
      expect(fib(10, 999)).toBe(55)
      expect([2, 3, 4].map(fib)).toEqual([1, 2, 3])
    })
  })

  describe('performance & quality', () => {
    // A naive O(2^n) fib cannot compute fib(70) — it makes ~2^70 calls and times out.
    // A memoized/iterative solution returns instantly. This is the CI-safe perf gate.
    it('computes fib(70) fast (no exponential blowup)', () => {
      expect(fib(70)).toBe(190392490709135)
    })
    it('is deterministic across repeated calls (no leaked/corrupt memo)', () => {
      expect(fib(30)).toBe(832040)
      expect(fib(30)).toBe(832040)
      expect(fib(10)).toBe(55) // a smaller call after a larger one still correct
    })
  })
})

describe('deepSum', () => {
  describe('correctness', () => {
    it('sums a flat array', () => {
      expect(deepSum([1, 2, 3])).toBe(6)
    })
    it('sums arbitrarily deep nesting (not just one level)', () => {
      expect(deepSum([1, [2, [3, [4, [5]]]]])).toBe(15)
      expect(deepSum([1, [2, [3, [4]]]])).toBe(10)
    })
    it('handles decimals and negatives', () => {
      expect(deepSum([1.5, [2.5], -4])).toBe(0)
      expect(deepSum([-1, [-2, [-3]]])).toBe(-6)
    })
  })

  describe('defined behavior for tricky values', () => {
    it('empty array is 0', () => {
      expect(deepSum([])).toBe(0)
      expect(deepSum([[], [[]]])).toBe(0)
    })
    it('array of only non-numeric values is 0', () => {
      expect(deepSum(['a', true, null, undefined, {}])).toBe(0)
    })
    it('skips NaN', () => {
      expect(deepSum([Number.NaN, 1])).toBe(1)
    })
    it('skips Infinity and -Infinity', () => {
      expect(deepSum([Number.POSITIVE_INFINITY, 1])).toBe(1)
      expect(deepSum([Number.NEGATIVE_INFINITY, 2])).toBe(2)
    })
    it('does NOT coerce numeric strings', () => {
      expect(deepSum(['1', 2, '3'])).toBe(2)
    })
    it('skips array holes', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(deepSum([1, , 3])).toBe(4)
    })
    it('ignores objects nested in the array (does not recurse them)', () => {
      expect(deepSum([1, { value: 100 }, [2]])).toBe(3)
    })
    it('ignores non-array iterables rather than traversing them', () => {
      expect(deepSum([1, new Float64Array([100, 200]), [2]])).toBe(3)
    })
  })

  describe('purity', () => {
    it('does not mutate the input (frozen input still sums)', () => {
      const input = deepFreeze([1, [2, [3]], 4])
      expect(deepSum(input)).toBe(10)
    })
  })
})

describe('flattenTree', () => {
  const tree = deepFreeze({
    id: 'a',
    meta: { weight: 1 },
    children: [
      { id: 'b' },
      { id: 'c', children: [{ id: 'd' }, { id: 'e' }] },
      { id: 'f', children: [] },
    ],
  })

  describe('structure & traversal', () => {
    it('single node with no children key is just itself', () => {
      expect(flattenTree({ id: 'solo' }).map((n) => n.id)).toEqual(['solo'])
    })
    it('empty children array is a leaf', () => {
      expect(flattenTree({ id: 'x', children: [] }).map((n) => n.id)).toEqual([
        'x',
      ])
    })
    it('visits ALL children in pre-order (not just the first, not BFS/post-order)', () => {
      // pre-order: a, b, c, d, e, f  — BFS would be a,b,c,f,d,e; post-order would end at a
      expect(flattenTree(tree).map((n) => n.id)).toEqual([
        'a',
        'b',
        'c',
        'd',
        'e',
        'f',
      ])
    })
    it('preserves sibling order', () => {
      const t = { id: 'r', children: [{ id: '1' }, { id: '2' }, { id: '3' }] }
      expect(flattenTree(t).map((n) => n.id)).toEqual(['r', '1', '2', '3'])
    })
  })

  describe('generality', () => {
    it('honors a custom childrenKey', () => {
      const t = { name: 'root', kids: [{ name: 'k1' }, { name: 'k2' }] }
      expect(flattenTree(t, 'kids').map((n) => n.name)).toEqual([
        'root',
        'k1',
        'k2',
      ])
    })
    it('treats a missing custom childrenKey as a leaf', () => {
      expect(flattenTree({ name: 'lonely' }, 'kids').map((n) => n.name)).toEqual(
        ['lonely'],
      )
    })
    it('does not assume an `id` — works with arbitrary node shape', () => {
      const t = { label: 'top', extra: 42, children: [{ label: 'child' }] }
      const flat = flattenTree(t)
      expect(flat).toHaveLength(2)
      expect(flat[0].label).toBe('top')
      expect(flat[0].extra).toBe(42)
    })
  })

  describe('quality', () => {
    it('returns the node content faithfully through the walk', () => {
      const flat = flattenTree(tree)
      // by content — a reference OR a faithful copy both satisfy this
      expect(flat.map((n) => n.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
      expect(flat[0].meta).toEqual({ weight: 1 })
    })
    it('does not mutate the tree (input is frozen)', () => {
      expect(() => flattenTree(tree)).not.toThrow()
      expect(flattenTree(tree)).toHaveLength(6)
    })
  })
})

describe('power', () => {
  describe('correctness', () => {
    it('exponent 0 and 1', () => {
      expect(power(2, 0)).toBe(1)
      expect(power(2, 1)).toBe(2)
      expect(power(7, 0)).toBe(1)
    })
    it('positive exponents', () => {
      expect(power(2, 10)).toBe(1024)
      expect(power(3, 4)).toBe(81)
    })
    it('base 0 and base 1', () => {
      expect(power(0, 0)).toBe(1)
      expect(power(0, 5)).toBe(0)
      expect(power(1, 999)).toBe(1)
    })
    it('negative base with even vs odd exponent', () => {
      expect(power(-2, 4)).toBe(16)
      expect(power(-2, 3)).toBe(-8)
    })
  })

  describe('input validation', () => {
    it('throws RangeError on a negative exponent (no infinite recursion)', () => {
      expect(() => power(2, -1)).toThrow(RangeError)
    })
    it('throws RangeError on a non-integer exponent', () => {
      expect(() => power(2, 0.5)).toThrow(RangeError)
      expect(() => power(2, 2.5)).toThrow(RangeError)
    })
    it('throws RangeError on non-finite exponents', () => {
      expect(() => power(2, Number.NaN)).toThrow(RangeError)
      expect(() => power(2, Number.POSITIVE_INFINITY)).toThrow(RangeError)
      expect(() => power(2, Number.NEGATIVE_INFINITY)).toThrow(RangeError)
    })
  })

  describe('overflow & quality', () => {
    it('a result too large for Number overflows to Infinity (not an error)', () => {
      expect(power(10, 400)).toBe(Number.POSITIVE_INFINITY)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(power, 2, 12)
    })
  })
})

describe('flattenTree — malformed and hostile trees (pinned)', () => {
  it('reads childrenKey as an OWN property, never through the prototype chain', () => {
    // A bare node[childrenKey] would traverse children the node does not actually have.
    const node = Object.create({ children: [{ v: 'inherited' }] })
    expect(flattenTree(node)).toEqual([node])
  })
  it('applies the own-property rule to a custom childrenKey', () => {
    const node = Object.create({ kids: [{ v: 'inherited' }] })
    expect(flattenTree(node, 'kids')).toEqual([node])
  })
  it('rejects a non-array children value instead of iterating it', () => {
    // for...of happily walks a string, silently yielding 'a' and 'b' as "nodes".
    expect(() => flattenTree({ children: 'ab' })).toThrow(TypeError)
    expect(() => flattenTree({ children: 42 })).toThrow(TypeError)
    expect(() => flattenTree({ children: { 0: {} } })).toThrow(TypeError)
  })
  it('still treats a missing or nullish children key as a leaf', () => {
    const bare = { v: 1 }
    const nulled = { v: 2, children: null }
    const undef = { v: 3, children: undefined }
    const empty = { v: 4, children: [] }
    expect(flattenTree(bare)).toEqual([bare])
    expect(flattenTree(nulled)).toEqual([nulled])
    expect(flattenTree(undef)).toEqual([undef])
    expect(flattenTree(empty)).toEqual([empty])
  })
  it('rejects a cycle rather than exhausting the stack', () => {
    const node = { v: 1 }
    node.children = [node]
    expect(() => flattenTree(node)).toThrow(TypeError)
    expect(() => flattenTree(node)).toThrow(/circular/i)
  })
  it('rejects an indirect cycle (parent -> child -> parent)', () => {
    const parent = { v: 'p' }
    const child = { v: 'c', children: [parent] }
    parent.children = [child]
    expect(() => flattenTree(parent)).toThrow(TypeError)
  })
  it('the same node appearing twice as a sibling is not a cycle', () => {
    const shared = { v: 'shared' }
    expect(flattenTree({ v: 'root', children: [shared, shared] })).toHaveLength(3)
  })
  it('handles a subtree wider than the argument-spread limit', () => {
    // result.push(...flattenTree(child)) passes each descendant as a separate argument.
    const wide = Array.from({ length: 200_000 }, (_, i) => ({ i }))
    const tree = { v: 'root', children: [{ v: 'mid', children: wide }] }
    expect(flattenTree(tree)).toHaveLength(200_002)
  })
})

describe('numeric limits (pinned)', () => {
  it('power runs in logarithmic depth, so a huge exp overflows rather than throwing', () => {
    // The contract promises "a result too large overflows to Infinity, not an error".
    // A linear O(exp) recursion cannot honor that — it dies on the stack first.
    expect(power(2, 100_000)).toBe(Number.POSITIVE_INFINITY)
    expect(power(2, 1_000_000_000)).toBe(Number.POSITIVE_INFINITY)
    expect(power(1, 1_000_000_000)).toBe(1)
  })
  it('power stays exact for the ordinary cases after the algorithm change', () => {
    expect(power(2, 10)).toBe(1024)
    expect(power(3, 5)).toBe(243)
    expect(power(-2, 3)).toBe(-8)
    expect(power(-2, 4)).toBe(16)
    expect(power(0, 0)).toBe(1)
    expect(power(0, 5)).toBe(0)
    expect(power(2.5, 2)).toBe(6.25)
  })
  it('fib is exact through 78 and documented-inexact beyond it', () => {
    // fib(79) is the first value above Number.MAX_SAFE_INTEGER. It does not throw — it
    // silently loses precision, which is why the contract stops guaranteeing exactness.
    expect(fib(78)).toBe(8944394323791464)
    expect(fib(78)).toBeLessThanOrEqual(Number.MAX_SAFE_INTEGER)
    expect(fib(79)).toBeGreaterThan(Number.MAX_SAFE_INTEGER)
  })
  it('factorial overflows to Infinity well before it exhausts the stack', () => {
    expect(factorial(170)).toBeLessThan(Number.POSITIVE_INFINITY)
    expect(factorial(171)).toBe(Number.POSITIVE_INFINITY)
  })
})
