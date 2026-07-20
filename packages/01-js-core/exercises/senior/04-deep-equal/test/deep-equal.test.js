import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { deepEqual } from '../src/index.js'

// ---------------------------------------------------------------------------
// Layer 1 — Correctness across the value taxonomy
// ---------------------------------------------------------------------------
describe('deepEqual — correctness', () => {
  it('compares flat objects by entries (order irrelevant)', () => {
    expect(deepEqual({ a: 1, b: 'x' }, { a: 1, b: 'x' })).toBe(true)
    expect(deepEqual({ a: 1, b: 'x' }, { b: 'x', a: 1 })).toBe(true)
    expect(deepEqual({ a: 1 }, { a: 2 })).toBe(false)
  })

  it('recurses into nested objects and arrays', () => {
    expect(deepEqual({ user: { tags: ['a', 'b'] } }, { user: { tags: ['a', 'b'] } })).toBe(true)
    expect(deepEqual({ user: { tags: ['a', 'b'] } }, { user: { tags: ['a', 'c'] } })).toBe(false)
  })

  it('compares arrays by length and element-wise', () => {
    expect(deepEqual([1, 2, 3], [1, 2, 3])).toBe(true)
    expect(deepEqual([1, 2, 3], [1, 2])).toBe(false)
    expect(deepEqual([1, 2, 3], [3, 2, 1])).toBe(false) // order matters for arrays
  })

  it('compares Dates by time value', () => {
    expect(deepEqual(new Date(1700000000000), new Date(1700000000000))).toBe(true)
    expect(deepEqual(new Date(1700000000000), new Date(1700000000001))).toBe(false)
  })

  it('compares RegExps by source and flags', () => {
    expect(deepEqual(/ab+c/gi, /ab+c/gi)).toBe(true)
    expect(deepEqual(/ab+c/g, /ab-c/g)).toBe(false)
    expect(deepEqual(/abc/g, /abc/i)).toBe(false) // same source, different flags
  })

  it('compares Maps regardless of insertion order', () => {
    const m1 = new Map([['a', 1], ['b', 2]])
    const m2 = new Map([['b', 2], ['a', 1]])
    expect(deepEqual(m1, m2)).toBe(true)
    expect(deepEqual(m1, new Map([['a', 1]]))).toBe(false)
    expect(deepEqual(m1, new Map([['a', 1], ['b', 3]]))).toBe(false)
  })

  it('compares Sets regardless of order', () => {
    expect(deepEqual(new Set([1, 2, 3]), new Set([3, 1, 2]))).toBe(true)
    expect(deepEqual(new Set([1, 2]), new Set([1, 3]))).toBe(false)
    expect(deepEqual(new Set([1]), new Set([1, 2]))).toBe(false)
  })

  it('compares functions by reference only', () => {
    const fn = () => 1
    expect(deepEqual(fn, fn)).toBe(true)
    expect(deepEqual({ cb: fn }, { cb: fn })).toBe(true)
    expect(deepEqual(() => 1, () => 1)).toBe(false) // identical source, distinct refs
  })

  it('compares TypedArrays and ArrayBuffers byte-wise', () => {
    expect(deepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true)
    expect(deepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false)
    expect(deepEqual(new Float64Array([1.5, 2.5]), new Float64Array([1.5, 2.5]))).toBe(true)
    expect(deepEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 2]).buffer)).toBe(true)
    expect(deepEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 3]).buffer)).toBe(false)
  })

  it('handles deeply nested mixed structures (Set/Map/Date/RegExp/array)', () => {
    const make = () => ({
      id: 7,
      tags: new Set([{ name: 'alpha' }, { name: 'beta' }]),
      history: [
        new Date(1700000000000),
        { action: 'create', meta: new Map([['depth', [1, [2]]]]) },
      ],
      pattern: /v\d+/i,
    })
    expect(deepEqual(make(), make())).toBe(true)
    const other = make()
    other.history[1].meta.get('depth')[1][0] = 99
    expect(deepEqual(make(), other)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Layer 2 — Primitive identity: SameValueZero, no coercion
// ---------------------------------------------------------------------------
describe('deepEqual — primitive identity (SameValueZero)', () => {
  it('compares primitives without coercion', () => {
    expect(deepEqual(1, 1)).toBe(true)
    expect(deepEqual('a', 'a')).toBe(true)
    expect(deepEqual(true, true)).toBe(true)
    expect(deepEqual(1, 2)).toBe(false)
    expect(deepEqual(1, '1')).toBe(false)
    expect(deepEqual(0, false)).toBe(false)
    expect(deepEqual('', false)).toBe(false)
  })

  it('handles null and undefined by identity, never conflated', () => {
    expect(deepEqual(null, null)).toBe(true)
    expect(deepEqual(undefined, undefined)).toBe(true)
    expect(deepEqual(null, undefined)).toBe(false)
    expect(deepEqual(null, {})).toBe(false)
    expect(deepEqual(undefined, 0)).toBe(false)
  })

  it('treats NaN as equal to NaN and +0 as equal to -0 (top-level and nested)', () => {
    expect(deepEqual(Number.NaN, Number.NaN)).toBe(true)
    expect(deepEqual(+0, -0)).toBe(true)
    expect(deepEqual([Number.NaN], [Number.NaN])).toBe(true)
    expect(deepEqual({ n: Number.NaN }, { n: Number.NaN })).toBe(true)
    expect(deepEqual(new Map([['k', Number.NaN]]), new Map([['k', Number.NaN]]))).toBe(true)
    expect(deepEqual(Number.NaN, 0)).toBe(false)
  })

  it('compares bigints and symbols by SameValueZero, distinct from numbers', () => {
    expect(deepEqual(1n, 1n)).toBe(true)
    expect(deepEqual(1n, 1)).toBe(false) // no cross-type coercion
    expect(deepEqual(9007199254740993n, 9007199254740993n)).toBe(true)
    const sym = Symbol('s')
    expect(deepEqual(sym, sym)).toBe(true)
    expect(deepEqual(Symbol('s'), Symbol('s'))).toBe(false) // distinct symbols
    expect(deepEqual(Symbol.for('x'), Symbol.for('x'))).toBe(true) // registered
  })
})

// ---------------------------------------------------------------------------
// Layer 3 — Defined behavior for tricky structures
// ---------------------------------------------------------------------------
describe('deepEqual — sparse arrays & key presence', () => {
  it('a sparse hole is not an explicit undefined; matching holes are equal', () => {
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([, 1], [undefined, 1])).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([, 1], [, 1])).toBe(true)
    expect(deepEqual([undefined, 1], [undefined, 1])).toBe(true)
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([1, , 3], [1, , 3])).toBe(true)
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([1, , 3], [1, undefined, 3])).toBe(false)
  })

  it('distinguishes missing keys from undefined values (key-count check)', () => {
    expect(deepEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false)
    expect(deepEqual({ a: undefined }, {})).toBe(false)
    expect(deepEqual({ a: undefined }, { a: undefined })).toBe(true)
    expect(deepEqual({ a: null }, { a: undefined })).toBe(false)
  })

  it('compares own enumerable symbol keys', () => {
    const tag = Symbol('tag')
    expect(deepEqual({ [tag]: 1 }, { [tag]: 1 })).toBe(true)
    expect(deepEqual({ [tag]: 1 }, { [tag]: 2 })).toBe(false)
    expect(deepEqual({ [tag]: 1 }, {})).toBe(false)
    expect(deepEqual({}, { [tag]: 1 })).toBe(false)
    const other = Symbol('tag')
    expect(deepEqual({ [tag]: 1 }, { [other]: 1 })).toBe(false) // distinct symbols
  })

  it('ignores non-enumerable own properties (only enumerable state counts)', () => {
    const withHidden = { a: 1 }
    Object.defineProperty(withHidden, 'hidden', { value: 999, enumerable: false })
    expect(deepEqual(withHidden, { a: 1 })).toBe(true)

    const hiddenSym = Symbol('h')
    const withHiddenSym = { a: 1 }
    Object.defineProperty(withHiddenSym, hiddenSym, { value: 1, enumerable: false })
    expect(deepEqual(withHiddenSym, { a: 1 })).toBe(true)
  })
})

describe('deepEqual — prototype identity gate', () => {
  it('objects with different prototypes are never equal', () => {
    expect(deepEqual({}, Object.create(null))).toBe(false)

    const orphanA = Object.create(null)
    orphanA.x = 1
    const orphanB = Object.create(null)
    orphanB.x = 1
    expect(deepEqual(orphanA, orphanB)).toBe(true) // two null-protos compare by content

    class Point {
      constructor(x, y) {
        this.x = x
        this.y = y
      }
    }
    expect(deepEqual(new Point(1, 2), { x: 1, y: 2 })).toBe(false) // class vs literal
    expect(deepEqual(new Point(1, 2), new Point(1, 2))).toBe(true)

    class Other {
      constructor(x, y) {
        this.x = x
        this.y = y
      }
    }
    expect(deepEqual(new Point(1, 2), new Other(1, 2))).toBe(false) // sibling classes
  })

  it('an array is never equal to an object with the same indices', () => {
    expect(deepEqual(['a', 'b'], { 0: 'a', 1: 'b', length: 2 })).toBe(false)
  })

  it('boxed primitives compare by wrapped value; never equal the bare primitive', () => {
    // eslint-disable-next-line no-new-wrappers
    expect(deepEqual(new Number(1), new Number(1))).toBe(true)
    // eslint-disable-next-line no-new-wrappers
    expect(deepEqual(new Number(1), new Number(2))).toBe(false)
    // eslint-disable-next-line no-new-wrappers
    expect(deepEqual(new Number(1), 1)).toBe(false)
    // eslint-disable-next-line no-new-wrappers
    expect(deepEqual(new String('a'), new String('a'))).toBe(true)
    // eslint-disable-next-line no-new-wrappers
    expect(deepEqual(new String('a'), { 0: 'a', length: 1 })).toBe(false)
    // eslint-disable-next-line no-new-wrappers
    expect(deepEqual(new Boolean(true), new Boolean(true))).toBe(true)
  })

  it('different TypedArray views/types are never equal, even with identical bytes', () => {
    expect(deepEqual(new Uint8Array([1, 2]), new Int8Array([1, 2]))).toBe(false)
    expect(deepEqual(new Uint8Array([0, 1]), new Uint16Array([256]))).toBe(false)
  })

  it('typed-array views compare by their own bytes, not the whole buffer', () => {
    const buffer = new Uint8Array([1, 2, 3, 4]).buffer
    const view = new Uint8Array(buffer, 1, 2) // [2, 3]
    expect(deepEqual(view, new Uint8Array([2, 3]))).toBe(true)
    expect(deepEqual(view, new Uint8Array([1, 2, 3, 4]))).toBe(false)
  })
})

describe('deepEqual — Date validity edge', () => {
  it('invalid Dates equal each other but not valid ones', () => {
    expect(deepEqual(new Date('nope'), new Date('also nope'))).toBe(true)
    expect(deepEqual(new Date('nope'), new Date(1700000000000))).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Layer 4 — Map key identity vs Set deep membership
// ---------------------------------------------------------------------------
describe('deepEqual — Map keys by identity, Set members by deep equality', () => {
  it('Map keys match by SameValueZero identity, values compare deeply', () => {
    expect(deepEqual(new Map([[{ k: 1 }, 'v']]), new Map([[{ k: 1 }, 'v']]))).toBe(false)

    const sharedKey = { k: 1 }
    expect(deepEqual(new Map([[sharedKey, { deep: 1 }]]), new Map([[sharedKey, { deep: 1 }]]))).toBe(true)
    expect(deepEqual(new Map([[sharedKey, { deep: 1 }]]), new Map([[sharedKey, { deep: 2 }]]))).toBe(false)

    expect(deepEqual(new Map([[Number.NaN, 'x']]), new Map([[Number.NaN, 'x']]))).toBe(true)
  })

  it('Set membership is by deep equality, with multiplicity', () => {
    expect(deepEqual(new Set([{ a: 1 }, { b: 2 }]), new Set([{ b: 2 }, { a: 1 }]))).toBe(true)
    expect(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 2 }]))).toBe(false)

    // Two distinct-but-deep-equal members need two partners on the other side.
    expect(deepEqual(new Set([{ v: 1 }, { v: 1 }]), new Set([{ v: 1 }, { v: 1 }]))).toBe(true)
    expect(deepEqual(new Set([{ v: 1 }, { v: 1 }]), new Set([{ v: 1 }, { v: 2 }]))).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Layer 5 — Cycles (the termination gate: naive solutions loop forever)
// ---------------------------------------------------------------------------
describe('deepEqual — cyclic structures terminate and compare correctly', () => {
  it('self-referencing structures with matching topology are equal', () => {
    const a = { name: 'root' }
    a.self = a
    const b = { name: 'root' }
    b.self = b
    expect(deepEqual(a, b)).toBe(true)
  })

  it('cyclic structures differing in a non-cyclic field are not equal', () => {
    const a = { x: 1 }
    a.self = a
    const b = { x: 2 }
    b.self = b
    expect(deepEqual(a, b)).toBe(false)
  })

  it('mutually-referencing pairs terminate and compare correctly', () => {
    const a1 = { tag: 'one' }
    const a2 = { tag: 'two', other: a1 }
    a1.other = a2
    const b1 = { tag: 'one' }
    const b2 = { tag: 'two', other: b1 }
    b1.other = b2
    expect(deepEqual(a1, b1)).toBe(true)

    const c1 = { tag: 'one' }
    const c2 = { tag: 'DIFFERENT', other: c1 }
    c1.other = c2
    expect(deepEqual(a1, c1)).toBe(false)
  })

  it('cyclic arrays and cycles through Map/Set containers are handled', () => {
    const a = [1]
    a.push(a)
    const b = [1]
    b.push(b)
    expect(deepEqual(a, b)).toBe(true)
    const c = [2]
    c.push(c)
    expect(deepEqual(a, c)).toBe(false)

    // Cycle threaded through a Map value.
    const ma = { reg: new Map() }
    ma.reg.set('self', ma)
    const mb = { reg: new Map() }
    mb.reg.set('self', mb)
    expect(deepEqual(ma, mb)).toBe(true)
  })

  it('an unequal comparison inside a Set probe does not poison later probes', () => {
    // Greedy Set matching re-compares pairs; a cycle mark that outlives its
    // stack frame would turn a "false" into a cached "true".
    const cyclicA = { v: 1 }
    cyclicA.self = cyclicA
    const cyclicB = { v: 1 }
    cyclicB.self = cyclicB
    const decoyA = { v: 2 }
    const decoyB = { v: 2 }
    expect(deepEqual(new Set([cyclicA, decoyA]), new Set([decoyB, cyclicB]))).toBe(true)
    expect(deepEqual(new Set([cyclicA, decoyA]), new Set([decoyB, { v: 3 }]))).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// Layer 6 — Purity: comparing never mutates either operand
// ---------------------------------------------------------------------------
describe('deepEqual — purity', () => {
  it('does not mutate either operand (both deeply frozen)', () => {
    const a = deepFreeze({ n: [1, { m: new Set([1, 2]) }], d: new Date(0) })
    const b = deepFreeze({ n: [1, { m: new Set([1, 2]) }], d: new Date(0) })
    expect(deepEqual(a, b)).toBe(true)
  })

  it('a frozen cyclic structure still compares without mutation', () => {
    const a = { name: 'x' }
    a.self = a
    const b = { name: 'x' }
    b.self = b
    deepFreeze(a)
    deepFreeze(b)
    expect(deepEqual(a, b)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Layer 7 — Determinism & symmetry
// ---------------------------------------------------------------------------
describe('deepEqual — determinism & symmetry', () => {
  it('is symmetric: deepEqual(a, b) === deepEqual(b, a)', () => {
    const pairs = [
      [{ a: [1, Number.NaN] }, { a: [1, Number.NaN] }],
      [new Set([{ x: 1 }, { x: 1 }]), new Set([{ x: 1 }, { x: 2 }])],
      [[undefined, 1], [, 1]], // eslint-disable-line no-sparse-arrays
      [new Map([[{}, 1]]), new Map([[{}, 1]])],
    ]
    for (const [a, b] of pairs) {
      expect(deepEqual(a, b)).toBe(deepEqual(b, a))
    }
  })

  it('repeated comparisons are deterministic (fresh cycle tracker each call)', () => {
    const a = { name: 'root' }
    a.self = a
    const b = { name: 'root' }
    b.self = b
    expectDeterministic(deepEqual, a, b)
    // The tracker must not leak between calls: a later unequal compare is honest.
    const c = { name: 'other' }
    c.self = c
    expect(deepEqual(a, c)).toBe(false)
    expect(deepEqual(a, b)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Layer 8 — Large-input correctness (CI-safe, no wall-clock)
// ---------------------------------------------------------------------------
describe('deepEqual — large inputs', () => {
  it('compares wide arrays element-wise in linear time', () => {
    const a = Array.from({ length: 100000 }, (_, i) => i)
    const b = Array.from({ length: 100000 }, (_, i) => i)
    expect(deepEqual(a, b)).toBe(true)
    b[99999] = -1
    expect(deepEqual(a, b)).toBe(false)
  })

  it('compares large Maps by key/value without order sensitivity', () => {
    const build = (reversed) => {
      const m = new Map()
      const range = [...Array(10000).keys()]
      for (const i of reversed ? range.reverse() : range) m.set(`k${i}`, i)
      return m
    }
    expect(deepEqual(build(false), build(true))).toBe(true)
    const off = build(false)
    off.set('k5000', -1)
    expect(deepEqual(build(false), off)).toBe(false)
  })

  it('terminates on a large cycle instead of recursing forever (naive gate)', () => {
    // A naive for-in solution with no cycle tracking hangs here; correct
    // solutions return in finite time.
    const a = {}
    let cursor = a
    for (let i = 0; i < 1000; i += 1) {
      cursor.next = { i }
      cursor = cursor.next
    }
    cursor.next = a // close the loop
    const b = {}
    cursor = b
    for (let i = 0; i < 1000; i += 1) {
      cursor.next = { i }
      cursor = cursor.next
    }
    cursor.next = b
    expect(deepEqual(a, b)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Layer 9 — Anti-pattern traps: rejects JSON.stringify shortcuts
// ---------------------------------------------------------------------------
describe('deepEqual — rejects serialization shortcuts', () => {
  it('is order-insensitive for object keys (JSON is order-sensitive)', () => {
    expect(deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true)
  })

  it('does not lose undefined or holes the way JSON.stringify does', () => {
    // JSON.stringify drops undefined values → { a: undefined } and {} would tie.
    expect(deepEqual({ a: undefined }, {})).toBe(false)
    // JSON.stringify serializes holes as null → would wrongly tie these.
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([, 1], [null, 1])).toBe(false)
  })

  it('handles values JSON.stringify throws on (BigInt, cycles)', () => {
    expect(deepEqual({ big: 1n }, { big: 1n })).toBe(true)
    expect(deepEqual({ big: 1n }, { big: 2n })).toBe(false)
    const a = {}
    a.self = a
    // JSON.stringify(a) would throw "Converting circular structure"; deepEqual must not.
    expect(() => deepEqual(a, a)).not.toThrow()
    expect(deepEqual(a, a)).toBe(true)
  })
})
