import { describe, expect, it, vi } from 'vitest'
import {
  createPrivateStore,
  createVisitedTracker,
  memoizeByObject,
} from '../src/index.js'

describe('weakmap-weakset — normal cases', () => {
  it('private store associates data with an object', () => {
    const store = createPrivateStore()
    const obj = { id: 1 }
    store.set(obj, { token: 'abc' })
    expect(store.has(obj)).toBe(true)
    expect(store.get(obj)).toEqual({ token: 'abc' })
  })

  it('private store keeps distinct objects independent', () => {
    const store = createPrivateStore()
    const a = { id: 1 }
    const b = { id: 1 }
    store.set(a, 'data-a')
    store.set(b, 'data-b')
    expect(store.get(a)).toBe('data-a')
    expect(store.get(b)).toBe('data-b')
    expect(store.has({ id: 1 })).toBe(false)
  })

  it('memoizeByObject caches per object identity', () => {
    const fn = vi.fn((obj) => obj.id * 2)
    const memoized = memoizeByObject(fn)
    const obj = { id: 5 }
    expect(memoized(obj)).toBe(10)
    expect(memoized(obj)).toBe(10)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('memoizeByObject computes separately for distinct objects', () => {
    const fn = vi.fn((obj) => obj.id * 2)
    const memoized = memoizeByObject(fn)
    expect(memoized({ id: 1 })).toBe(2)
    expect(memoized({ id: 2 })).toBe(4)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('visited tracker records and reports objects', () => {
    const tracker = createVisitedTracker()
    const node = {}
    expect(tracker.wasVisited(node)).toBe(false)
    tracker.markVisited(node)
    expect(tracker.wasVisited(node)).toBe(true)
    expect(tracker.wasVisited({})).toBe(false)
  })
})

describe('weakmap-weakset — edge cases', () => {
  it('get/has on an unknown object return undefined/false', () => {
    const store = createPrivateStore()
    expect(store.get({})).toBeUndefined()
    expect(store.has({})).toBe(false)
  })

  it('memoizeByObject treats a cached undefined result as a hit', () => {
    const fn = vi.fn(() => undefined)
    const memoized = memoizeByObject(fn)
    const obj = {}
    expect(memoized(obj)).toBeUndefined()
    expect(memoized(obj)).toBeUndefined()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('functions are valid object keys', () => {
    const store = createPrivateStore()
    const key = () => {}
    store.set(key, 'fn-data')
    expect(store.get(key)).toBe('fn-data')
  })

  it('private store rejects primitive keys with a TypeError', () => {
    const store = createPrivateStore()
    expect(() => store.set(1, 'x')).toThrow(TypeError)
    expect(() => store.get('str')).toThrow(TypeError)
    expect(() => store.has(null)).toThrow(TypeError)
    expect(() => store.set(undefined, 'x')).toThrow(TypeError)
  })

  it('memoizeByObject rejects primitive arguments with a TypeError', () => {
    const memoized = memoizeByObject((x) => x)
    expect(() => memoized(42)).toThrow(TypeError)
    expect(() => memoized(null)).toThrow(TypeError)
  })

  it('visited tracker rejects primitive arguments with a TypeError', () => {
    const tracker = createVisitedTracker()
    expect(() => tracker.markVisited('x')).toThrow(TypeError)
    expect(() => tracker.wasVisited(0)).toThrow(TypeError)
  })
})
