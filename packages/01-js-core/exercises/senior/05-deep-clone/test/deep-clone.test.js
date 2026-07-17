import { describe, expect, it } from 'vitest'
import { deepClone } from '../src/index.js'

describe('deepClone — normal cases', () => {
  it('returns primitives unchanged', () => {
    expect(deepClone(42)).toBe(42)
    expect(deepClone('hi')).toBe('hi')
    expect(deepClone(true)).toBe(true)
    expect(deepClone(null)).toBe(null)
    expect(deepClone(undefined)).toBe(undefined)
    expect(deepClone(10n)).toBe(10n)
    expect(Number.isNaN(deepClone(NaN))).toBe(true)
    const sym = Symbol('s')
    expect(deepClone(sym)).toBe(sym)
  })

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

  it('clones arrays deeply', () => {
    const original = [[1, 2], [3, [4]]]
    const clone = deepClone(original)
    expect(Array.isArray(clone)).toBe(true)
    expect(clone).toEqual(original)
    expect(clone).not.toBe(original)
    expect(clone[1][1]).not.toBe(original[1][1])
  })

  it('returns functions by reference (documented decision)', () => {
    const fn = () => 7
    expect(deepClone(fn)).toBe(fn)
    const clone = deepClone({ handler: fn })
    expect(clone.handler).toBe(fn)
  })

  it('clones Date with the same timestamp', () => {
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
    expect(clonedKey).not.toBe(key)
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
    expect(clone.has(item)).toBe(false) // the object member was cloned, not shared
    expect([...clone].find((v) => typeof v === 'object')).toEqual({ tag: 'a' })
  })

  it('clones TypedArrays and ArrayBuffers into independent memory', () => {
    const original = new Uint8Array([1, 2, 3])
    const clone = deepClone(original)
    expect(clone).toBeInstanceOf(Uint8Array)
    expect([...clone]).toEqual([1, 2, 3])
    expect(clone.buffer).not.toBe(original.buffer)
    original[0] = 99
    expect(clone[0]).toBe(1)

    const buffer = new Uint8Array([7, 8]).buffer
    const bufferClone = deepClone(buffer)
    expect(bufferClone).toBeInstanceOf(ArrayBuffer)
    expect(bufferClone).not.toBe(buffer)
    expect(bufferClone.byteLength).toBe(2)
    expect([...new Uint8Array(bufferClone)]).toEqual([7, 8])
  })

  it('preserves the prototype: class instances stay instances', () => {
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

  it('copies own enumerable symbol keys', () => {
    const tag = Symbol('tag')
    const original = { [tag]: { deep: true } }
    const clone = deepClone(original)
    expect(clone[tag]).toEqual({ deep: true })
    expect(clone[tag]).not.toBe(original[tag])
  })
})

describe('deepClone — edge cases', () => {
  it('handles a self-referencing object without infinite recursion', () => {
    const original = { name: 'root' }
    original.self = original
    const clone = deepClone(original)
    expect(clone.name).toBe('root')
    expect(clone.self).toBe(clone)
    expect(clone.self).not.toBe(original)
  })

  it('preserves diamond references: shared objects stay shared in the clone', () => {
    const shared = { x: 1 }
    const original = { a: { ref: shared }, b: { ref: shared } }
    const clone = deepClone(original)
    expect(clone.a.ref).toBe(clone.b.ref)
    expect(clone.a.ref).not.toBe(shared)
    expect(clone.a.ref).toEqual({ x: 1 })
  })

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

  it('handles null-prototype objects without crashing', () => {
    const original = Object.create(null)
    original.key = { v: 1 }
    const clone = deepClone(original)
    expect(Object.getPrototypeOf(clone)).toBe(null)
    expect(clone.key).toEqual({ v: 1 })
    expect(clone.key).not.toBe(original.key)
  })

  it('handles a cycle through a Map value back to the parent', () => {
    const original = { registry: new Map() }
    original.registry.set('parent', original)
    const clone = deepClone(original)
    expect(clone.registry).toBeInstanceOf(Map)
    expect(clone.registry).not.toBe(original.registry)
    expect(clone.registry.get('parent')).toBe(clone)
  })

  it('clones empty containers', () => {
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
})
