import { describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { range, seq } from '../src/index.js'

// ---------------------------------------------------------------------------
// range
// ---------------------------------------------------------------------------

describe('range', () => {
  describe('correctness', () => {
    it('yields [start, end) with the default step', () => {
      expect([...range(0, 5)]).toEqual([0, 1, 2, 3, 4])
      expect([...range(2, 3)]).toEqual([2])
    })

    it('is empty when start meets or passes end', () => {
      expect([...range(3, 3)]).toEqual([])
      expect([...range(5, 2)]).toEqual([]) // ascending default step can never reach a lower bound
    })

    it('honors a custom positive step (end is exclusive)', () => {
      expect([...range(0, 10, 3)]).toEqual([0, 3, 6, 9])
      expect([...range(0, 9, 3)]).toEqual([0, 3, 6]) // 9 excluded
    })

    it('counts down with a negative step', () => {
      expect([...range(5, 0, -1)]).toEqual([5, 4, 3, 2, 1])
      expect([...range(10, 0, -3)]).toEqual([10, 7, 4, 1])
    })

    it('supports fractional steps', () => {
      expect([...range(0, 2, 0.5)]).toEqual([0, 0.5, 1, 1.5])
    })
  })

  describe('defined behavior — infinite ranges (end omitted)', () => {
    it('is infinite ascending when end is omitted, consumed lazily via take', () => {
      expect([...seq(range(5)).take(4)]).toEqual([5, 6, 7, 8])
    })

    it('is infinite descending when end is omitted and step is negative', () => {
      expect([...seq(range(5, undefined, -1)).take(4)]).toEqual([5, 4, 3, 2])
    })
  })

  describe('input validation', () => {
    it('rejects a zero step eagerly (at call time, not on consumption)', () => {
      expect(() => range(0, 5, 0)).toThrow(RangeError)
    })

    it('rejects a non-finite step eagerly', () => {
      expect(() => range(0, 5, Number.POSITIVE_INFINITY)).toThrow(RangeError)
      expect(() => range(0, 5, Number.NaN)).toThrow(RangeError)
    })
  })

  describe('re-iterability & determinism', () => {
    it('is re-iterable: each [Symbol.iterator]() starts a fresh walk', () => {
      const r = range(0, 3)
      expect([...r]).toEqual([0, 1, 2])
      expect([...r]).toEqual([0, 1, 2])
    })

    it('produces identical output across repeated consumption', () => {
      expectDeterministic((r) => [...r], range(0, 10, 2))
    })
  })
})

// ---------------------------------------------------------------------------
// seq — wrapper basics
// ---------------------------------------------------------------------------

describe('seq — as an iterable wrapper', () => {
  describe('correctness', () => {
    it('wraps an array and is itself iterable (for...of and spread)', () => {
      expect([...seq([1, 2, 3])]).toEqual([1, 2, 3])
      const collected = []
      for (const value of seq([1, 2, 3])) collected.push(value)
      expect(collected).toEqual([1, 2, 3])
    })

    it('wraps a Set', () => {
      expect(seq(new Set(['a', 'b', 'a'])).toArray()).toEqual(['a', 'b'])
    })

    it('wraps a string (strings are iterable — one char per element)', () => {
      expect(seq('abc').toArray()).toEqual(['a', 'b', 'c'])
    })

    it('wraps a Map (yields entries)', () => {
      expect(
        seq(
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
        ).toArray(),
      ).toEqual([
        ['a', 1],
        ['b', 2],
      ])
    })

    it('wraps another seq', () => {
      expect(seq(seq([1, 2, 3]).map((x) => x + 1)).toArray()).toEqual([2, 3, 4])
    })
  })

  describe('re-iterability follows the source', () => {
    it('an array source can be consumed twice with equal results', () => {
      const s = seq([1, 2, 3]).map((x) => x + 1)
      expect(s.toArray()).toEqual([2, 3, 4])
      expect(s.toArray()).toEqual([2, 3, 4])
      expectDeterministic((chain) => chain.toArray(), s)
    })

    it('a generator source is single-pass: the second consumption is empty (documented)', () => {
      function* gen() {
        yield 1
        yield 2
      }
      const s = seq(gen()).map((x) => x * 10)
      expect(s.toArray()).toEqual([10, 20])
      expect(s.toArray()).toEqual([])
    })
  })
})

// ---------------------------------------------------------------------------
// stages: map / filter / take / drop / flatMap
// ---------------------------------------------------------------------------

describe('map', () => {
  describe('correctness', () => {
    it('transforms each element', () => {
      expect(seq([1, 2, 3]).map((x) => x * 2).toArray()).toEqual([2, 4, 6])
    })
  })

  describe('laziness', () => {
    it('calls the mapper exactly once per element, only on consumption', () => {
      const mapper = vi.fn((x) => x)
      const chain = seq([1, 2, 3]).map(mapper)
      expect(mapper).not.toHaveBeenCalled()
      chain.toArray()
      expect(mapper).toHaveBeenCalledTimes(3)
    })

    it('re-runs the mapper on each fresh consumption of a re-iterable source', () => {
      const mapper = vi.fn((x) => x)
      const chain = seq([1, 2]).map(mapper)
      chain.toArray()
      chain.toArray()
      expect(mapper).toHaveBeenCalledTimes(4)
    })
  })
})

describe('filter', () => {
  describe('correctness', () => {
    it('keeps only matching elements', () => {
      expect(seq([1, 2, 3, 4]).filter((x) => x % 2 === 0).toArray()).toEqual([
        2, 4,
      ])
    })

    it('a predicate matching nothing on a finite source yields []', () => {
      expect(seq([1, 3, 5]).filter((x) => x % 2 === 0).toArray()).toEqual([])
    })
  })

  describe('laziness', () => {
    it('calls the predicate exactly once per element pulled', () => {
      const predicate = vi.fn((x) => x > 1)
      seq([1, 2, 3]).filter(predicate).toArray()
      expect(predicate).toHaveBeenCalledTimes(3)
    })
  })
})

describe('take & drop', () => {
  describe('correctness', () => {
    it('take yields the first n; drop skips the first n', () => {
      expect(seq(range(0, 10)).drop(3).take(4).toArray()).toEqual([3, 4, 5, 6])
    })

    it('take beyond the length yields everything available', () => {
      expect(seq([1, 2]).take(5).toArray()).toEqual([1, 2])
    })

    it('drop beyond the length yields []', () => {
      expect(seq([1, 2]).drop(5).toArray()).toEqual([])
    })
  })

  describe('laziness on infinite sources', () => {
    it('take(3) over an infinite chain calls the mapper exactly 3 times then terminates', () => {
      const mapper = vi.fn((x) => x * 2)
      expect(seq(range(0)).map(mapper).take(3).toArray()).toEqual([0, 2, 4])
      expect(mapper).toHaveBeenCalledTimes(3)
    })

    it('take(0) over an infinite source never pulls a single element', () => {
      let pulls = 0
      function* infinite() {
        while (true) {
          pulls++
          yield pulls
        }
      }
      expect(seq(infinite()).take(0).toArray()).toEqual([])
      expect(pulls).toBe(0)
    })
  })

  describe('input validation (eager, at call time)', () => {
    it('take rejects negative, NaN, and non-integer counts with RangeError', () => {
      const s = seq([1, 2, 3])
      expect(() => s.take(-1)).toThrow(RangeError)
      expect(() => s.take(Number.NaN)).toThrow(RangeError)
      expect(() => s.take(1.5)).toThrow(RangeError)
    })

    it('drop rejects negative, NaN, and non-integer counts with RangeError', () => {
      const s = seq([1, 2, 3])
      expect(() => s.drop(-1)).toThrow(RangeError)
      expect(() => s.drop(Number.NaN)).toThrow(RangeError)
      expect(() => s.drop(2.5)).toThrow(RangeError)
    })

    it('validates before any element is pulled', () => {
      let pulls = 0
      function* counter() {
        while (true) {
          pulls++
          yield pulls
        }
      }
      expect(() => seq(counter()).take(-1)).toThrow(RangeError)
      expect(pulls).toBe(0)
    })
  })
})

describe('flatMap', () => {
  describe('correctness', () => {
    it('maps and flattens one level', () => {
      expect(seq([1, 2, 3]).flatMap((x) => [x, x * 10]).toArray()).toEqual([
        1, 10, 2, 20, 3, 30,
      ])
    })

    it('flattens exactly one level — nested arrays stay nested', () => {
      expect(seq([[1, [2]]]).flatMap((x) => x).toArray()).toEqual([1, [2]])
    })
  })

  describe('defined behavior — what flattens vs what passes through', () => {
    it('flattens arrays and Sets but never strings; non-iterables pass through', () => {
      const result = seq([1, [2, [3]], 'ab', new Set([4, 5]), null])
        .flatMap((x) => x)
        .toArray()
      expect(result).toEqual([1, 2, [3], 'ab', 4, 5, null])
    })

    it('flattens any iterable the callback returns, e.g. a Map (into entries)', () => {
      const result = seq([1])
        .flatMap(() => new Map([['k', 'v']]))
        .toArray()
      expect(result).toEqual([['k', 'v']])
    })

    it('passes numbers, objects without an iterator, and undefined through intact', () => {
      const obj = { not: 'iterable' }
      expect(seq([1, 2]).flatMap((x) => (x === 1 ? obj : undefined)).toArray()).toEqual(
        [obj, undefined],
      )
    })
  })

  describe('laziness', () => {
    it('calls the callback exactly once per source element', () => {
      const fn = vi.fn((x) => [x])
      seq([1, 2, 3]).flatMap(fn).toArray()
      expect(fn).toHaveBeenCalledTimes(3)
    })
  })
})

// ---------------------------------------------------------------------------
// eager consumers: toArray / reduce / first
// ---------------------------------------------------------------------------

describe('reduce', () => {
  describe('correctness', () => {
    it('folds from an explicit initial value', () => {
      expect(seq([1, 2, 3, 4]).reduce((acc, x) => acc + x, 100)).toBe(110)
    })

    it('seeds from the first element when no initial value is given', () => {
      expect(seq([1, 2, 3]).reduce((acc, x) => acc + x)).toBe(6)
    })

    it('a single element with no initial value returns that element without calling the reducer', () => {
      const reducer = vi.fn((a, b) => a + b)
      expect(seq([42]).reduce(reducer)).toBe(42)
      expect(reducer).not.toHaveBeenCalled()
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('an empty sequence with an initial value returns that initial value', () => {
      const reducer = vi.fn((a, b) => a + b)
      expect(seq([]).reduce(reducer, 7)).toBe(7)
      expect(reducer).not.toHaveBeenCalled()
    })

    it('reducing an empty sequence with no initial value throws TypeError', () => {
      expect(() => seq([]).reduce((a, b) => a + b)).toThrow(TypeError)
    })
  })
})

describe('first', () => {
  it('returns the first element', () => {
    expect(seq([7, 8]).first()).toBe(7)
  })

  it('returns undefined for an empty sequence', () => {
    expect(seq([]).first()).toBeUndefined()
  })

  it('terminates on an infinite chain', () => {
    expect(seq(range(0)).map((x) => x + 100).first()).toBe(100)
  })

  it('pulls only what it needs — the mapper runs at most once', () => {
    const mapper = vi.fn((x) => x)
    seq(range(0)).map(mapper).first()
    expect(mapper).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// laziness & composition (the core contract)
// ---------------------------------------------------------------------------

describe('laziness & composition', () => {
  it('building a chain executes nothing until consumption', () => {
    const mapper = vi.fn((x) => x)
    const predicate = vi.fn(() => true)
    const flat = vi.fn((x) => [x])
    seq([1, 2, 3]).map(mapper).filter(predicate).flatMap(flat).take(2)
    expect(mapper).not.toHaveBeenCalled()
    expect(predicate).not.toHaveBeenCalled()
    expect(flat).not.toHaveBeenCalled()
  })

  it('composes lazily over an infinite range, pulling only what take needs', () => {
    const square = vi.fn((n) => n * n)
    const result = seq(range(1))
      .map(square)
      .filter((n) => n % 2 === 1)
      .take(3)
      .toArray()
    expect(result).toEqual([1, 9, 25])
    // squares of 1..5 were pulled to find 3 odd squares — no more
    expect(square).toHaveBeenCalledTimes(5)
  })
})

// ---------------------------------------------------------------------------
// early-termination cleanup (return() propagation)
// ---------------------------------------------------------------------------

describe('early-termination cleanup', () => {
  it('truncation by take runs the source generator’s finally exactly once', () => {
    const cleanup = vi.fn()
    function* source() {
      try {
        yield 1
        yield 2
        yield 3
      } finally {
        cleanup()
      }
    }
    expect(seq(source()).map((x) => x * 2).take(2).toArray()).toEqual([2, 4])
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('first() closes the chain: the source generator’s finally runs', () => {
    const cleanup = vi.fn()
    function* source() {
      try {
        yield 'a'
        yield 'b'
      } finally {
        cleanup()
      }
    }
    expect(seq(source()).first()).toBe('a')
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('propagates return() through nested stages, innermost cleanup first', () => {
    const order = []
    function* inner() {
      try {
        yield 1
        yield 2
        yield 3
      } finally {
        order.push('inner')
      }
    }
    function* outer() {
      try {
        yield inner()
      } finally {
        order.push('outer')
      }
    }
    // take(2) truncates while consuming `inner`; return() must close `inner`
    // then unwind to close `outer`.
    expect(seq(outer()).flatMap((x) => x).take(2).toArray()).toEqual([1, 2])
    expect(order).toEqual(['inner', 'outer'])
  })
})

// ---------------------------------------------------------------------------
// purity & O(1)-memory (no buffering)
// ---------------------------------------------------------------------------

describe('purity & memory', () => {
  it('does not mutate a frozen array source', () => {
    const input = deepFreeze([1, 2, 3])
    const chain = seq(input).map((x) => x * 2)
    expect(chain.toArray()).toEqual([2, 4, 6])
    expect(chain.toArray()).toEqual([2, 4, 6])
    expect(input).toEqual([1, 2, 3])
  })

  it('does not mutate frozen nested values passed through flatMap', () => {
    const input = deepFreeze(['ab', [1, 2]])
    expect(seq(input).flatMap((x) => x).toArray()).toEqual(['ab', 1, 2])
  })

  it('buffers no stage: take over a billion-element range is instant (O(1) memory)', () => {
    // A solution that materialises the source ([...iterable]) would exhaust memory
    // here; a streaming one pulls exactly what take needs.
    const mapper = vi.fn((x) => x)
    const result = seq(range(0, 1_000_000_000)).map(mapper).take(5).toArray()
    expect(result).toEqual([0, 1, 2, 3, 4])
    expect(mapper).toHaveBeenCalledTimes(5)
  })
})
