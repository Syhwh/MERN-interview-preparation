import { describe, expect, it } from 'vitest'
import { deepEqual } from '../src/index.js'

describe('deep-equal — normal cases', () => {
  it('compares primitives without coercion', () => {
    expect(deepEqual(1, 1)).toBe(true)
    expect(deepEqual('a', 'a')).toBe(true)
    expect(deepEqual(true, true)).toBe(true)
    expect(deepEqual(1, 2)).toBe(false)
    expect(deepEqual(1, '1')).toBe(false)
    expect(deepEqual(0, false)).toBe(false)
  })

  it('handles null and undefined by identity', () => {
    expect(deepEqual(null, null)).toBe(true)
    expect(deepEqual(undefined, undefined)).toBe(true)
    expect(deepEqual(null, undefined)).toBe(false)
    expect(deepEqual(null, {})).toBe(false)
  })

  it('compares flat objects by entries', () => {
    expect(deepEqual({ a: 1, b: 'x' }, { a: 1, b: 'x' })).toBe(true)
    expect(deepEqual({ a: 1, b: 'x' }, { b: 'x', a: 1 })).toBe(true) // order irrelevant
    expect(deepEqual({ a: 1 }, { a: 2 })).toBe(false)
  })

  it('recurses into nested objects and arrays', () => {
    expect(deepEqual({ user: { tags: ['a', 'b'] } }, { user: { tags: ['a', 'b'] } })).toBe(true)
    expect(deepEqual({ user: { tags: ['a', 'b'] } }, { user: { tags: ['a', 'c'] } })).toBe(false)
  })

  it('compares arrays by length and elements', () => {
    expect(deepEqual([1, 2, 3], [1, 2, 3])).toBe(true)
    expect(deepEqual([1, 2, 3], [1, 2])).toBe(false)
    expect(deepEqual([1, 2, 3], [3, 2, 1])).toBe(false)
  })

  it('compares Dates by time value', () => {
    expect(deepEqual(new Date(1700000000000), new Date(1700000000000))).toBe(true)
    expect(deepEqual(new Date(1700000000000), new Date(1700000000001))).toBe(false)
  })

  it('compares RegExps by source and flags', () => {
    expect(deepEqual(/ab+c/gi, /ab+c/gi)).toBe(true)
    expect(deepEqual(/ab+c/g, /ab-c/g)).toBe(false)
  })

  it('compares Maps regardless of insertion order', () => {
    const m1 = new Map([['a', 1], ['b', 2]])
    const m2 = new Map([['b', 2], ['a', 1]])
    expect(deepEqual(m1, m2)).toBe(true)
    expect(deepEqual(m1, new Map([['a', 1]]))).toBe(false) // size mismatch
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
    expect(deepEqual(() => 1, () => 1)).toBe(false)
  })

  it('compares TypedArrays and ArrayBuffers byte-wise', () => {
    expect(deepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true)
    expect(deepEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false)
    expect(deepEqual(new Float64Array([1.5, 2.5]), new Float64Array([1.5, 2.5]))).toBe(true)
    expect(deepEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 2]).buffer)).toBe(true)
    expect(deepEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 3]).buffer)).toBe(false)
  })

  it('handles deeply nested mixed structures', () => {
    const make = () => ({
      id: 7,
      tags: new Set([{ name: 'alpha' }, { name: 'beta' }]),
      history: [new Date(1700000000000), { action: 'create', meta: new Map([['depth', [1, [2]]]]) }],
      pattern: /v\d+/i,
    })
    expect(deepEqual(make(), make())).toBe(true)
    const other = make()
    other.history[1].meta.get('depth')[1][0] = 99
    expect(deepEqual(make(), other)).toBe(false)
  })
})

describe('deep-equal — edge cases', () => {
  it('treats NaN as equal to NaN and +0 as equal to -0 (SameValueZero)', () => {
    expect(deepEqual(NaN, NaN)).toBe(true)
    expect(deepEqual(+0, -0)).toBe(true)
    expect(deepEqual([NaN], [NaN])).toBe(true)
    expect(deepEqual({ n: NaN }, { n: NaN })).toBe(true)
    expect(deepEqual(NaN, 0)).toBe(false)
  })

  it('invalid Dates equal each other but not valid ones', () => {
    expect(deepEqual(new Date('nope'), new Date('also nope'))).toBe(true)
    expect(deepEqual(new Date('nope'), new Date(1700000000000))).toBe(false)
  })

  it('RegExps with the same source but different flags are not equal', () => {
    expect(deepEqual(/abc/g, /abc/i)).toBe(false)
  })

  it('a sparse hole is not an explicit undefined', () => {
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([, 1], [undefined, 1])).toBe(false)
    // eslint-disable-next-line no-sparse-arrays
    expect(deepEqual([, 1], [, 1])).toBe(true) // matching holes are fine
    expect(deepEqual([undefined, 1], [undefined, 1])).toBe(true)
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
  })

  it('objects with different prototypes are never equal', () => {
    expect(deepEqual({}, Object.create(null))).toBe(false)

    const orphanA = Object.create(null)
    orphanA.x = 1
    const orphanB = Object.create(null)
    orphanB.x = 1
    expect(deepEqual(orphanA, orphanB)).toBe(true)

    class Point {
      constructor(x, y) {
        this.x = x
        this.y = y
      }
    }
    expect(deepEqual(new Point(1, 2), { x: 1, y: 2 })).toBe(false)
    expect(deepEqual(new Point(1, 2), new Point(1, 2))).toBe(true)
  })

  it('an array is never equal to an object with the same indices', () => {
    expect(deepEqual(['a', 'b'], { 0: 'a', 1: 'b', length: 2 })).toBe(false)
  })

  it('Map keys match by SameValueZero identity, values compare deeply', () => {
    // Structurally equal — but distinct — key objects are different keys.
    expect(deepEqual(new Map([[{ k: 1 }, 'v']]), new Map([[{ k: 1 }, 'v']]))).toBe(false)

    const sharedKey = { k: 1 }
    expect(deepEqual(new Map([[sharedKey, { deep: 1 }]]), new Map([[sharedKey, { deep: 1 }]]))).toBe(true)
    expect(deepEqual(new Map([[sharedKey, { deep: 1 }]]), new Map([[sharedKey, { deep: 2 }]]))).toBe(false)

    expect(deepEqual(new Map([[NaN, 'x']]), new Map([[NaN, 'x']]))).toBe(true)
  })

  it('Set membership is by deep equality, with multiplicity', () => {
    expect(deepEqual(new Set([{ a: 1 }, { b: 2 }]), new Set([{ b: 2 }, { a: 1 }]))).toBe(true)
    expect(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 2 }]))).toBe(false)

    // Two distinct-but-deep-equal members need two partners on the other side.
    expect(deepEqual(new Set([{ v: 1 }, { v: 1 }]), new Set([{ v: 1 }, { v: 1 }]))).toBe(true)
    expect(deepEqual(new Set([{ v: 1 }, { v: 1 }]), new Set([{ v: 1 }, { v: 2 }]))).toBe(false)
  })

  it('different TypedArray types are never equal, even with identical bytes', () => {
    expect(deepEqual(new Uint8Array([1, 2]), new Int8Array([1, 2]))).toBe(false)
  })

  it('typed-array views compare by their own bytes, not the whole buffer', () => {
    const buffer = new Uint8Array([1, 2, 3, 4]).buffer
    const view = new Uint8Array(buffer, 1, 2) // [2, 3]
    expect(deepEqual(view, new Uint8Array([2, 3]))).toBe(true)
    expect(deepEqual(view, new Uint8Array([1, 2, 3, 4]))).toBe(false)
  })

  it('boxed primitives compare by wrapped value and never equal the bare primitive', () => {
    expect(deepEqual(new Number(1), new Number(1))).toBe(true)
    expect(deepEqual(new Number(1), new Number(2))).toBe(false)
    expect(deepEqual(new Number(1), 1)).toBe(false)
    expect(deepEqual(new String('a'), new String('a'))).toBe(true)
    expect(deepEqual(new String('a'), { 0: 'a', length: 1 })).toBe(false)
  })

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

  it('cyclic arrays are handled', () => {
    const a = [1]
    a.push(a)
    const b = [1]
    b.push(b)
    expect(deepEqual(a, b)).toBe(true)

    const c = [2]
    c.push(c)
    expect(deepEqual(a, c)).toBe(false)
  })

  it('an unequal comparison inside a Set probe does not poison later probes', () => {
    // Greedy Set matching compares the same nested pair more than once; a
    // cycle mark that outlives its stack frame would turn a "false" into a
    // cached "true". Both sets contain deep-equal cyclic members plus a decoy.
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
