import { describe, expect, it, vi } from 'vitest'
import { createBatcher } from '../src/index.js'

// ---------------------------------------------------------------------------
// correctness — coalescing & per-item delivery
// ---------------------------------------------------------------------------

describe('createBatcher — coalescing & delivery', () => {
  it('coalesces every add() from the same tick into one processBatch call', async () => {
    const processBatch = vi.fn(async (items) => items.map((x) => x * 2))
    const batcher = createBatcher(processBatch)
    const [a, b, c] = await Promise.all([
      batcher.add(1),
      batcher.add(2),
      batcher.add(3),
    ])
    expect(processBatch).toHaveBeenCalledTimes(1)
    expect(processBatch).toHaveBeenCalledWith([1, 2, 3])
    expect([a, b, c]).toEqual([2, 4, 6])
  })

  it('resolves each caller with its own result, matched by input order', async () => {
    const batcher = createBatcher(async (items) => items.map((s) => s.toUpperCase()))
    const first = batcher.add('a')
    const second = batcher.add('b')
    // await out of order to prove index-based matching, not resolution order
    await expect(second).resolves.toBe('B')
    await expect(first).resolves.toBe('A')
  })

  it('delivers falsy results (null / 0 / undefined) by index without confusion', async () => {
    const batcher = createBatcher(async () => [0, null, undefined])
    const [a, b, c] = await Promise.all([
      batcher.add('x'),
      batcher.add('y'),
      batcher.add('z'),
    ])
    expect(a).toBe(0)
    expect(b).toBeNull()
    expect(c).toBeUndefined()
  })

  it('a single add produces a batch of exactly one item', async () => {
    const processBatch = vi.fn(async (items) => items.map((x) => `${x}!`))
    const batcher = createBatcher(processBatch)
    await expect(batcher.add('solo')).resolves.toBe('solo!')
    expect(processBatch).toHaveBeenCalledWith(['solo'])
  })

  it('supports a synchronous processBatch (plain array return)', async () => {
    const batcher = createBatcher((items) => items.map((x) => x + 1))
    await expect(batcher.add(1)).resolves.toBe(2)
  })
})

// ---------------------------------------------------------------------------
// batch boundaries — ticks & mid-flight adds
// ---------------------------------------------------------------------------

describe('createBatcher — batch boundaries', () => {
  it('add() calls from separate ticks produce separate batches', async () => {
    const processBatch = vi.fn(async (items) => items)
    const batcher = createBatcher(processBatch)
    const first = batcher.add(1)
    await Promise.resolve() // tick boundary: batch [1] has dispatched
    const second = batcher.add(2)
    await Promise.all([first, second])
    expect(processBatch).toHaveBeenCalledTimes(2)
    expect(processBatch).toHaveBeenNthCalledWith(1, [1])
    expect(processBatch).toHaveBeenNthCalledWith(2, [2])
  })

  it('an add() made while an async batch is in flight joins the NEXT batch', async () => {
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
    const second = batcher.add(2) // mid-flight → must NOT mutate the in-flight batch
    release()
    await expect(first).resolves.toBe(10)
    await expect(second).resolves.toBe(20)
    expect(calls).toEqual([[1], [2]])
  })

  it('a reentrant add() inside processBatch lands in a later batch (no infinite loop)', async () => {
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

// ---------------------------------------------------------------------------
// error semantics
// ---------------------------------------------------------------------------

describe('createBatcher — error semantics', () => {
  it('a rejection rejects every promise of that batch with the SAME error object', async () => {
    const boom = new Error('backend down')
    const batcher = createBatcher(async () => {
      throw boom
    })
    const first = batcher.add(1)
    const second = batcher.add(2)
    await expect(first).rejects.toBe(boom)
    await expect(second).rejects.toBe(boom)
  })

  it('a synchronous throw in processBatch rejects the whole batch', async () => {
    const batcher = createBatcher(() => {
      throw new Error('sync boom')
    })
    const first = batcher.add(1)
    const second = batcher.add(2)
    await expect(first).rejects.toThrow('sync boom')
    await expect(second).rejects.toThrow('sync boom')
  })

  it('recovers: an error batch is followed by a working batch', async () => {
    let fail = true
    const batcher = createBatcher(async (items) => {
      if (fail) throw new Error('transient')
      return items.map((x) => x + 100)
    })
    await expect(batcher.add(1)).rejects.toThrow('transient')
    fail = false
    await expect(batcher.add(2)).resolves.toBe(102)
  })

  it('rejects the whole batch with a descriptive error on a wrong-length result', async () => {
    const batcher = createBatcher(async () => [42]) // one result for two items
    const first = batcher.add('a')
    const second = batcher.add('b')
    await expect(first).rejects.toThrow(/2 item/)
    await expect(second).rejects.toThrow(/expected/i)
  })

  it('rejects the whole batch when processBatch returns a non-array', async () => {
    const nullBatcher = createBatcher(async () => null)
    await expect(nullBatcher.add(1)).rejects.toThrow(/array/i)
    const objBatcher = createBatcher(async () => ({ 0: 'x' }))
    await expect(objBatcher.add(1)).rejects.toThrow(/array/i)
  })

  it('an error batch caught via add() leaks no unhandled rejection through flush()', async () => {
    const batcher = createBatcher(async () => {
      throw new Error('boom')
    })
    const caught = batcher.add(1).catch(() => 'handled')
    // flush()'s completion promise must resolve, never reject — it awaits the
    // batch's settlement, and per-item errors are delivered through add() only.
    await expect(batcher.flush()).resolves.toBeUndefined()
    await expect(caught).resolves.toBe('handled')
  })
})

// ---------------------------------------------------------------------------
// flush
// ---------------------------------------------------------------------------

describe('createBatcher — flush', () => {
  it('dispatches pending items synchronously and the microtask does not re-process', async () => {
    const processBatch = vi.fn((items) => items.map((x) => x))
    const batcher = createBatcher(processBatch)
    const result = batcher.add('x')
    const flushed = batcher.flush()
    expect(processBatch).toHaveBeenCalledTimes(1) // dispatched inside flush(), synchronously
    await expect(result).resolves.toBe('x')
    await flushed
    await Promise.resolve() // let the originally-scheduled microtask fire
    expect(processBatch).toHaveBeenCalledTimes(1) // still exactly once
  })

  it('flush() with an empty queue resolves and never calls processBatch', async () => {
    const processBatch = vi.fn(async (items) => items)
    const batcher = createBatcher(processBatch)
    await expect(batcher.flush()).resolves.toBeUndefined()
    expect(processBatch).not.toHaveBeenCalled()
  })

  it('flush() returns a promise that settles once the async batch fully completes', async () => {
    let settled = false
    const batcher = createBatcher(async (items) => {
      await Promise.resolve()
      settled = true
      return items
    })
    batcher.add(1)
    await batcher.flush()
    expect(settled).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// scheduling discipline (microtask, not macrotask) & determinism
// ---------------------------------------------------------------------------

describe('createBatcher — scheduling discipline', () => {
  it('schedules on the microtask queue, not a macrotask (setTimeout)', async () => {
    let macrotaskRan = false
    setTimeout(() => {
      macrotaskRan = true
    }, 0)
    const batcher = createBatcher(async (items) => items)
    // If scheduling used setTimeout, this add could not settle before the
    // macrotask above; a microtask-scheduled batch settles first.
    await batcher.add(1)
    expect(macrotaskRan).toBe(false)
  })

  it('two independent batchers do not interfere', async () => {
    const seenA = []
    const seenB = []
    const a = createBatcher(async (items) => {
      seenA.push([...items])
      return items
    })
    const b = createBatcher(async (items) => {
      seenB.push([...items])
      return items.map((x) => -x)
    })
    const [ra, rb] = await Promise.all([a.add(1), b.add(2)])
    expect(ra).toBe(1)
    expect(rb).toBe(-2)
    expect(seenA).toEqual([[1]])
    expect(seenB).toEqual([[2]])
  })

  it('same-tick add order is preserved regardless of add count', async () => {
    const batcher = createBatcher(async (items) => items)
    const inputs = ['c', 'a', 'b', 'a']
    const results = await Promise.all(inputs.map((x) => batcher.add(x)))
    expect(results).toEqual(inputs) // order preserved, duplicates kept
  })
})

// ---------------------------------------------------------------------------
// complexity / performance — coalescing IS the optimization (CI-safe)
// ---------------------------------------------------------------------------

describe('createBatcher — coalescing at scale', () => {
  it('a large same-tick burst becomes exactly ONE processBatch call', async () => {
    const processBatch = vi.fn(async (items) => items.map((x) => x * 3))
    const batcher = createBatcher(processBatch)
    const N = 1000
    const promises = Array.from({ length: N }, (_, i) => batcher.add(i))
    const results = await Promise.all(promises)
    // A non-coalescing implementation would make N calls (the very bug this
    // pattern exists to prevent). One call, N items, correct per-item results.
    expect(processBatch).toHaveBeenCalledTimes(1)
    expect(processBatch.mock.calls[0][0]).toHaveLength(N)
    expect(results).toEqual(Array.from({ length: N }, (_, i) => i * 3))
  })
})
