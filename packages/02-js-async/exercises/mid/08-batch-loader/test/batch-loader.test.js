import { describe, expect, it, vi } from 'vitest'
import { createLoader } from '../src/index.js'

describe('createLoader — normal cases', () => {
  it('collects loads in one tick into a single batchFn call', async () => {
    const batchFn = vi.fn(async (ids) => ids.map((id) => `value:${id}`))
    const loader = createLoader(batchFn)
    const results = await Promise.all([loader.load(1), loader.load(2), loader.load(3)])
    expect(results).toEqual(['value:1', 'value:2', 'value:3'])
    expect(batchFn).toHaveBeenCalledTimes(1)
    expect(batchFn).toHaveBeenCalledWith([1, 2, 3])
  })

  it('resolves each caller by index, even when ids are not ordered', async () => {
    const batchFn = vi.fn(async (ids) => ids.map((id) => id * 10))
    const loader = createLoader(batchFn)
    const p2 = loader.load(2)
    const p1 = loader.load(1)
    expect(await p2).toBe(20)
    expect(await p1).toBe(10)
    expect(batchFn).toHaveBeenCalledWith([2, 1])
  })

  it('supports a synchronous (non-async) batchFn', async () => {
    const batchFn = vi.fn((ids) => ids.map((id) => id + 1))
    const loader = createLoader(batchFn)
    const results = await Promise.all([loader.load(10), loader.load(20)])
    expect(results).toEqual([11, 21])
    expect(batchFn).toHaveBeenCalledTimes(1)
  })
})

describe('createLoader — edge cases', () => {
  it('loads in two separate ticks produce two batches', async () => {
    const batchFn = vi.fn(async (ids) => ids.map((id) => `v:${id}`))
    const loader = createLoader(batchFn)
    const p1 = loader.load(1)
    await Promise.resolve() // let the first batch dispatch
    const p2 = loader.load(2)
    await Promise.all([p1, p2])
    expect(batchFn).toHaveBeenCalledTimes(2)
    expect(batchFn).toHaveBeenNthCalledWith(1, [1])
    expect(batchFn).toHaveBeenNthCalledWith(2, [2])
  })

  it('rejects all callers when batchFn returns a wrong-length array', async () => {
    const batchFn = vi.fn(() => [1]) // one value for two ids in the same batch
    const loader = createLoader(batchFn)
    const p1 = loader.load('a').catch((e) => e)
    const p2 = loader.load('b').catch((e) => e)
    const [e1, e2] = await Promise.all([p1, p2])
    expect(e1).toBeInstanceOf(TypeError)
    expect(e2).toBeInstanceOf(TypeError)
  })

  it('rejects all callers of a batch when batchFn rejects', async () => {
    const boom = new Error('batch failed')
    const batchFn = vi.fn(async () => {
      throw boom
    })
    const loader = createLoader(batchFn)
    const p1 = loader.load(1).catch((e) => e)
    const p2 = loader.load(2).catch((e) => e)
    const [e1, e2] = await Promise.all([p1, p2])
    expect(e1).toBe(boom)
    expect(e2).toBe(boom)
    expect(batchFn).toHaveBeenCalledTimes(1)
  })

  it('rejects all callers when batchFn returns a non-array', async () => {
    const batchFn = vi.fn(async () => 'not an array')
    const loader = createLoader(batchFn)
    const e1 = await loader.load(1).catch((e) => e)
    expect(e1).toBeInstanceOf(TypeError)
  })

  it('throws synchronously when batchFn is not a function', () => {
    expect(() => createLoader(null)).toThrow(TypeError)
  })
})
