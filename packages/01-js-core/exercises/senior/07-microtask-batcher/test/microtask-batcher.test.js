import { describe, expect, it, vi } from 'vitest'
import { createBatcher } from '../src/index.js'

describe('createBatcher — normal cases', () => {
  it('coalesces all add() calls from the same tick into one processBatch call', async () => {
    const processBatch = vi.fn(async (items) => items.map((x) => x * 2))
    const batcher = createBatcher(processBatch)
    const [a, b, c] = await Promise.all([batcher.add(1), batcher.add(2), batcher.add(3)])
    expect(processBatch).toHaveBeenCalledTimes(1)
    expect(processBatch).toHaveBeenCalledWith([1, 2, 3])
    expect([a, b, c]).toEqual([2, 4, 6])
  })

  it('resolves each caller with its own result, matched by input order', async () => {
    const batcher = createBatcher(async (items) => items.map((s) => s.toUpperCase()))
    const first = batcher.add('a')
    const second = batcher.add('b')
    await expect(second).resolves.toBe('B')
    await expect(first).resolves.toBe('A')
  })

  it('separate ticks produce separate batches', async () => {
    const processBatch = vi.fn(async (items) => items)
    const batcher = createBatcher(processBatch)
    const first = batcher.add(1)
    await Promise.resolve() // tick boundary: the microtask has dispatched batch [1]
    const second = batcher.add(2)
    await Promise.all([first, second])
    expect(processBatch).toHaveBeenCalledTimes(2)
    expect(processBatch).toHaveBeenNthCalledWith(1, [1])
    expect(processBatch).toHaveBeenNthCalledWith(2, [2])
  })

  it('supports a synchronous processBatch (plain array return)', async () => {
    const batcher = createBatcher((items) => items.map((x) => x + 1))
    await expect(batcher.add(1)).resolves.toBe(2)
  })

  it('flush dispatches pending items synchronously, and the microtask does not re-process', async () => {
    const processBatch = vi.fn((items) => items.map((x) => x))
    const batcher = createBatcher(processBatch)
    const result = batcher.add('x')
    const flushed = batcher.flush()
    expect(processBatch).toHaveBeenCalledTimes(1) // dispatched inside flush(), not later
    await expect(result).resolves.toBe('x')
    await flushed
    await Promise.resolve() // let the originally scheduled microtask fire
    expect(processBatch).toHaveBeenCalledTimes(1)
  })
})

describe('createBatcher — edge cases', () => {
  it('a single add produces a batch of one', async () => {
    const processBatch = vi.fn(async (items) => items.map((x) => `${x}!`))
    const batcher = createBatcher(processBatch)
    await expect(batcher.add('solo')).resolves.toBe('solo!')
    expect(processBatch).toHaveBeenCalledTimes(1)
    expect(processBatch).toHaveBeenCalledWith(['solo'])
  })

  it('adds made while a batch is processing go to the next batch', async () => {
    let release
    const gate = new Promise((resolve) => {
      release = resolve
    })
    const calls = []
    const batcher = createBatcher(async (items) => {
      calls.push([...items])
      await gate
      return items.map((x) => x * 10)
    })
    const first = batcher.add(1)
    await Promise.resolve() // batch [1] dispatched and now awaiting the gate
    const second = batcher.add(2) // arrives mid-flight → must join the NEXT batch
    release()
    await expect(first).resolves.toBe(10)
    await expect(second).resolves.toBe(20)
    expect(calls).toEqual([[1], [2]])
  })

  it('a processBatch rejection rejects every promise of that batch with the same error', async () => {
    const boom = new Error('backend down')
    const batcher = createBatcher(async () => {
      throw boom
    })
    const first = batcher.add(1)
    const second = batcher.add(2)
    await expect(first).rejects.toBe(boom)
    await expect(second).rejects.toBe(boom)
  })

  it('a synchronous throw in processBatch also rejects the whole batch', async () => {
    const batcher = createBatcher(() => {
      throw new Error('sync boom')
    })
    await expect(batcher.add(1)).rejects.toThrow('sync boom')
  })

  it('an error batch is followed by a working batch (the batcher recovers)', async () => {
    let fail = true
    const batcher = createBatcher(async (items) => {
      if (fail) throw new Error('transient')
      return items.map((x) => x + 100)
    })
    await expect(batcher.add(1)).rejects.toThrow('transient')
    fail = false
    await expect(batcher.add(2)).resolves.toBe(102)
  })

  it('rejects the whole batch when processBatch returns the wrong number of results', async () => {
    const batcher = createBatcher(async () => [42]) // always one result
    const first = batcher.add('a')
    const second = batcher.add('b')
    await expect(first).rejects.toThrow(/2 item/)
    await expect(second).rejects.toThrow(/expected/i)
  })

  it('rejects the whole batch when processBatch returns a non-array', async () => {
    const batcher = createBatcher(async () => null)
    await expect(batcher.add(1)).rejects.toThrow(/array/i)
  })

  it('flush with an empty queue resolves and does not call processBatch', async () => {
    const processBatch = vi.fn(async (items) => items)
    const batcher = createBatcher(processBatch)
    await expect(batcher.flush()).resolves.toBeUndefined()
    expect(processBatch).not.toHaveBeenCalled()
  })

  it('a reentrant add inside processBatch lands in a later batch', async () => {
    const calls = []
    let innerPromise
    const batcher = createBatcher(async (items) => {
      calls.push([...items])
      if (items.includes('outer')) innerPromise = batcher.add('inner')
      return items.map((x) => `${x}-done`)
    })
    await expect(batcher.add('outer')).resolves.toBe('outer-done')
    await expect(innerPromise).resolves.toBe('inner-done')
    expect(calls).toEqual([['outer'], ['inner']])
  })
})
