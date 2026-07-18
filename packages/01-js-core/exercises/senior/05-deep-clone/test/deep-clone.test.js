import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { deepClone } from '../src/index.js'

// ---------------------------------------------------------------------------
// Layer 1 — Correctness across the value taxonomy
// ---------------------------------------------------------------------------
describe('deepClone — primitives pass through', () => {
  it('returns every primitive unchanged (including NaN, bigint, symbol)', () => {
    expect(deepClone(42)).toBe(42)
    expect(deepClone('hi')).toBe('hi')
    expect(deepClone(true)).toBe(true)
    expect(deepClone(null)).toBe(null)
    expect(deepClone(undefined)).toBe(undefined)
    expect(deepClone(10n)).toBe(10n)
    expect(Number.isNaN(deepClone(Number.NaN))).toBe(true)
    expect(Object.is(deepClone(-0), -0)).toBe(true)
    const sym = Symbol('s')
    expect(deepClone(sym)).toBe(sym)
  })

  it('returns functions by reference (documented decision)', () => {
    const fn = () => 7
    expect(deepClone(fn)).toBe(fn)
    const clone = deepClone({ handler: fn })
    expect(clone.handler).toBe(fn)
  })
})

describe('deepClone — structural clones are independent', () => {
  it('clones nested plain objects into independent copies', () => {
    const original = { a: 1, nested: { b: [2, { c: 3 }] } }
    const clone = deepClone(original)
    expect(clone).toEqual(original)
    expect(clone).not.toBe(original)
    expect(clone.nested).not.toBe(original.nested)
    expect(clone.nested.b[1]).not.toBe(original.nested.b[1])
    clone.nested.b[1].c = 99
    expect(original.nested.b[1].c).toBe(3)
  })

  it('clones arrays deeply and independently', () => {
    const original = [[1, 2], [3, [4]]]
    const clone = deepClone(original)
    expect(Array.isArray(clone)).toBe(true)
    expect(clone).toEqual(original)
    expect(clone).not.toBe(original)
    expect(clone[1][1]).not.toBe(original[1][1])
    clone[1][1][0] = 99
    expect(original[1][1][0]).toBe(4)
  })

  it('copies own enumerable symbol keys, deeply cloned', () => {
    const tag = Symbol('tag')
    const original = { [tag]: { deep: true } }
    const clone = deepClone(original)
    expect(clone[tag]).toEqual({ deep: true })
    expect(clone[tag]).not.toBe(original[tag])
  })
})

describe('deepClone — built-in container types', () => {
  it('clones Date with the same timestamp, independent instance', () => {
    const original = new Date('2024-03-01T12:00:00Z')
    const clone = deepClone(original)
    expect(clone).toBeInstanceOf(Date)
    expect(clone).not.toBe(original)
    expect(clone.getTime()).toBe(original.getTime())
  })

  it('clones RegExp with source, flags, and lastIndex', () => {
    const original = /ab+c/gi
    original.lastIndex = 3
    const clone = deepClone(original)
    expect(clone).toBeInstanceOf(RegExp)
    expect(clone).not.toBe(original)
    expect(clone.source).toBe('ab+c')
    expect(clone.flags).toBe('gi')
    expect(clone.lastIndex).toBe(3)
  })

  it('deep-clones Map keys and values', () => {
    const key = { id: 1 }
    const original = new Map([[key, { total: 10 }]])
    const clone = deepClone(original)
    expect(clone).toBeInstanceOf(Map)
    expect(clone).not.toBe(original)
    expect(clone.size).toBe(1)
    const [clonedKey] = clone.keys()
    expect(clonedKey).not.toBe(key) // keys are cloned, not shared
    expect(clonedKey).toEqual(key)
    expect(clone.get(clonedKey)).toEqual({ total: 10 })
    expect(clone.get(clonedKey)).not.toBe(original.get(key))
  })

  it('deep-clones Set values', () => {
    const item = { tag: 'a' }
    const original = new Set([item, 2])
    const clone = deepClone(original)
    expect(clone).toBeInstanceOf(Set)
    expect(clone).not.toBe(original)
    expect(clone.size).toBe(2)
    expect(clone.has(2)).toBe(true)
    expect(clone.has(item)).toBe(false) // the object member was cloned
    expect([...clone].find((v) => typeof v === 'object')).toEqual({ tag: 'a' })
  })

  it('clones TypedArrays and ArrayBuffers into independent memory', () => {
    const original = new Uint8Array([1, 2, 3])
    const clone = deepClone(original)
    expect(clone).toBeInstanceOf(Uint8Array)
    expect([...clone]).toEqual([1, 2, 3])
    expect(clone.buffer).not.toBe(original.buffer)
    original[0] = 99
    expect(clone[0]).toBe(1) // truly independent memory

    const buffer = new Uint8Array([7, 8]).buffer
    const bufferClone = deepClone(buffer)
    expect(bufferClone).toBeInstanceOf(ArrayBuffer)
    expect(bufferClone).not.toBe(buffer)
    expect(bufferClone.byteLength).toBe(2)
    expect([...new Uint8Array(bufferClone)]).toEqual([7, 8])
  })

  it('clones a typed-array view by its own byte range', () => {
    const backing = new Uint8Array([10, 20, 30, 40])
    const view = new Uint8Array(backing.buffer, 1, 2) // [20, 30]
    const clone = deepClone(view)
    expect([...clone]).toEqual([20, 30])
    expect(clone.buffer).not.toBe(view.buffer)
    backing[1] = 99
    expect(clone[0]).toBe(20)
  })
})

describe('deepClone — prototype preservation', () => {
  it('class instances stay instances of their class (structuredClone would not)', () => {
    class Point {
      constructor(x, y) {
        this.x = x
        this.y = y
      }
      norm() {
        return Math.hypot(this.x, this.y)
      }
    }
    const clone = deepClone(new Point(3, 4))
    expect(clone).toBeInstanceOf(Point)
    expect(clone.x).toBe(3)
    expect(clone.norm()).toBe(5)
  })

  it('null-prototype objects stay null-prototype', () => {
    const original = Object.create(null)
    original.key = { v: 1 }
    const clone = deepClone(original)
    expect(Object.getPrototypeOf(clone)).toBe(null)
    expect(clone.key).toEqual({ v: 1 })
    expect(clone.key).not.toBe(original.key)
  })
})

// ---------------------------------------------------------------------------
// Layer 2 — Defined behavior for tricky inputs
// ---------------------------------------------------------------------------
describe('deepClone — tricky inputs', () => {
  it('preserves sparse-array holes as holes, not undefined', () => {
    // eslint-disable-next-line no-sparse-arrays
    const original = [1, , 3]
    const clone = deepClone(original)
    expect(clone.length).toBe(3)
    expect(1 in clone).toBe(false)
    expect(Object.keys(clone)).toEqual(['0', '2'])
    expect(clone[0]).toBe(1)
    expect(clone[2]).toBe(3)
  })

  it('clones empty containers of every kind', () => {
    expect(deepClone({})).toEqual({})
    expect(deepClone([])).toEqual([])
    const emptyMap = deepClone(new Map())
    expect(emptyMap).toBeInstanceOf(Map)
    expect(emptyMap.size).toBe(0)
    const emptySet = deepClone(new Set())
    expect(emptySet).toBeInstanceOf(Set)
    expect(emptySet.size).toBe(0)
    const emptyBytes = deepClone(new Uint8Array(0))
    expect(emptyBytes).toBeInstanceOf(Uint8Array)
    expect(emptyBytes.length).toBe(0)
  })

  it('snapshots getters: current value becomes a plain data property', () => {
    const original = {
      base: 10,
      get doubled() {
        return this.base * 2
      },
    }
    const clone = deepClone(original)
    expect(clone.doubled).toBe(20)
    const descriptor = Object.getOwnPropertyDescriptor(clone, 'doubled')
    expect(descriptor.get).toBeUndefined()
    expect(descriptor.value).toBe(20)
    original.base = 50
    expect(clone.doubled).toBe(20) // snapshot, not a live accessor
  })

  it('defines clone properties as data (does not trigger inherited setters)', () => {
    // A prototype with a throwing setter: plain assignment on the clone would
    // trip it; defining an own data property must not.
    const proto = {}
    let setterCalls = 0
    Object.defineProperty(proto, 'danger', {
      set() {
        setterCalls++
        throw new Error('setter must not run during clone')
      },
      configurable: true,
    })
    const original = Object.create(proto)
    Object.defineProperty(original, 'danger', {
      value: 7,
      enumerable: true,
      writable: true,
      configurable: true,
    })
    const clone = deepClone(original)
    expect(clone.danger).toBe(7)
    expect(setterCalls).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// Layer 3 — Identity preservation: cycles & shared references
// ---------------------------------------------------------------------------
describe('deepClone — cycles and shared references', () => {
  it('handles a self-referencing object without infinite recursion', () => {
    const original = { name: 'root' }
    original.self = original
    const clone = deepClone(original)
    expect(clone.name).toBe('root')
    expect(clone.self).toBe(clone) // cycle re-points to the clone, not the original
    expect(clone.self).not.toBe(original)
  })

  it('preserves diamond references: shared object stays one shared clone', () => {
    const shared = { x: 1 }
    const original = { a: { ref: shared }, b: { ref: shared } }
    const clone = deepClone(original)
    expect(clone.a.ref).toBe(clone.b.ref) // still one object, seen through two paths
    expect(clone.a.ref).not.toBe(shared) // and it is a clone
    expect(clone.a.ref).toEqual({ x: 1 })
  })

  it('handles a cycle through a Map value back to the parent', () => {
    const original = { registry: new Map() }
    original.registry.set('parent', original)
    const clone = deepClone(original)
    expect(clone.registry).toBeInstanceOf(Map)
    expect(clone.registry).not.toBe(original.registry)
    expect(clone.registry.get('parent')).toBe(clone)
  })

  it('preserves shared identity through Set and Array containers', () => {
    const shared = { id: 1 }
    const original = { set: new Set([shared]), list: [shared] }
    const clone = deepClone(original)
    const fromSet = [...clone.set][0]
    expect(fromSet).toBe(clone.list[0]) // one clone reached via two containers
    expect(fromSet).not.toBe(shared)
  })
})

// ---------------------------------------------------------------------------
// Layer 4 — Purity: the input is never mutated
// ---------------------------------------------------------------------------
describe('deepClone — purity', () => {
  it('does not mutate a deeply-frozen input', () => {
    const original = deepFreeze({
      a: 1,
      nested: { list: [1, 2, { deep: true }] },
      when: new Date(0),
      tags: new Set(['x']),
    })
    const clone = deepClone(original)
    expect(clone).toEqual(original)
    expect(clone).not.toBe(original)
    expect(clone.nested).not.toBe(original.nested)
    // Frozen source is untouched and still independent from the (mutable) clone.
    clone.nested.list[2].deep = false
    expect(original.nested.list[2].deep).toBe(true)
  })

  it('clones a frozen cyclic input without mutating it', () => {
    const original = { name: 'x' }
    original.self = original
    deepFreeze(original)
    const clone = deepClone(original)
    expect(clone.self).toBe(clone)
    expect(clone).not.toBe(original)
  })
})

// ---------------------------------------------------------------------------
// Layer 5 — Determinism
// ---------------------------------------------------------------------------
describe('deepClone — determinism', () => {
  it('cloning the same input twice yields structurally-equal, distinct clones', () => {
    const original = { a: [1, { b: new Map([['k', 2]]) }], d: new Date(10) }
    const first = expectDeterministic(deepClone, original)
    const second = deepClone(original)
    expect(second).toEqual(first)
    expect(second).not.toBe(first)
    expect(second.a[1].b).not.toBe(first.a[1].b)
  })
})

// ---------------------------------------------------------------------------
// Layer 6 — Large-input correctness (CI-safe perf gate via shared-ref memoization)
// ---------------------------------------------------------------------------
describe('deepClone — large / shared-heavy inputs', () => {
  it('clones a shared-subtree diamond DAG in linear time (memoized, not 2^depth)', () => {
    // Each level points to ONE shared child from two slots. A clone that does
    // not consult a `seen` registry re-clones the shared subtree exponentially
    // (2^depth) and hangs; the correct O(n) clone returns instantly.
    const depth = 50
    let node = { leaf: true }
    for (let i = 0; i < depth; i += 1) {
      node = { left: node, right: node, i }
    }
    const clone = deepClone(node)
    // Walk once (O(depth)) collecting BOOLEANS — never hand the shared-node DAG
    // objects to expect(), whose diff serializer would expand it to 2^depth.
    let cursor = clone
    let originalCursor = node
    let sharedIdentityHeld = true
    let everyLevelCloned = true
    for (let i = 0; i < depth; i += 1) {
      if (cursor.left !== cursor.right) sharedIdentityHeld = false
      if (cursor === originalCursor) everyLevelCloned = false
      cursor = cursor.left
      originalCursor = originalCursor.left
    }
    expect(sharedIdentityHeld).toBe(true) // shared subtree stays one clone
    expect(everyLevelCloned).toBe(true) // and none is the original
    expect(cursor.leaf).toBe(true)
  })

  it('clones a wide flat array independently', () => {
    const original = Array.from({ length: 100000 }, (_, i) => ({ i }))
    const clone = deepClone(original)
    expect(clone).toHaveLength(100000)
    expect(clone[0]).not.toBe(original[0])
    expect(clone[99999]).toEqual({ i: 99999 })
    clone[0].i = -1
    expect(original[0].i).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// Layer 7 — Anti-pattern traps: rejects JSON / structuredClone shortcuts
// ---------------------------------------------------------------------------
describe('deepClone — rejects lossy shortcuts', () => {
  it('keeps Date, Map, Set as their real types (JSON would stringify/flatten them)', () => {
    const original = { d: new Date(0), m: new Map([['k', 1]]), s: new Set([1]) }
    const clone = deepClone(original)
    expect(clone.d).toBeInstanceOf(Date)
    expect(clone.m).toBeInstanceOf(Map)
    expect(clone.s).toBeInstanceOf(Set)
  })

  it('preserves undefined values and holes (JSON drops them)', () => {
    const clone = deepClone({ a: undefined, b: 1 })
    expect('a' in clone).toBe(true)
    expect(clone.a).toBe(undefined)
    // eslint-disable-next-line no-sparse-arrays
    const arrClone = deepClone([1, , 3])
    expect(1 in arrClone).toBe(false) // a hole, not null (JSON would emit null)
  })
})
