import { describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { asyncPool, asyncPoolSettled } from '../src/index.js'

/** A promise you settle from the outside. */
function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Flush enough microtask turns for settlement chains to propagate. */
async function flushMicrotasks(turns = 20) {
  for (let i = 0; i < turns; i++) await null
}

describe('asyncPool — correctness & ordering', () => {
  it('resolves with results in input order for mixed sync and async workers', async () => {
    const results = await asyncPool(2, ['a', 'b', 'c', 'd'], (item, index) =>
      index % 2 === 0 ? `${item}${index}` : Promise.resolve(`${item}${index}`),
    )
    expect(results).toEqual(['a0', 'b1', 'c2', 'd3'])
  })

  it('passes the item and its 0-based input index to the worker', async () => {
    const worker = vi.fn((item, index) => item * 10 + index)
    await asyncPool(3, [7, 8, 9], worker)
    expect(worker.mock.calls).toEqual([
      [7, 0],
      [8, 1],
      [9, 2],
    ])
  })

  it('keeps results in input order when completion order is reversed', async () => {
    const gates = [deferred(), deferred(), deferred()]
    const pool = asyncPool(3, [0, 1, 2], async (i) => {
      await gates[i].promise
      return `done-${i}`
    })
    // Settle in reverse input order.
    gates[2].resolve()
    gates[1].resolve()
    gates[0].resolve()
    await expect(pool).resolves.toEqual(['done-0', 'done-1', 'done-2'])
  })

  it('accepts a worker that returns a plain thenable (coerced like a promise)', async () => {
    const results = await asyncPool(2, [1, 2, 3], (x) => ({
      then: (res) => res(x * 2),
    }))
    expect(results).toEqual([2, 4, 6])
  })

  it('runs everything concurrently when limit >= item count, results still ordered', async () => {
    const started = []
    const gate = deferred()
    const pool = asyncPool(10, [0, 1, 2], (i) => {
      started.push(i)
      return gate.promise.then(() => i)
    })
    await flushMicrotasks()
    expect(started).toEqual([0, 1, 2])
    gate.resolve()
    await expect(pool).resolves.toEqual([0, 1, 2])
  })
})

describe('asyncPool — bounded concurrency (high-water mark)', () => {
  it('never exceeds the limit with limit 2', async () => {
    const gates = new Map()
    let inFlight = 0
    let highWater = 0
    const pool = asyncPool(2, [0, 1, 2, 3, 4], (i) => {
      inFlight++
      highWater = Math.max(highWater, inFlight)
      const gate = deferred()
      gates.set(i, gate)
      return gate.promise.then(() => {
        inFlight--
        return i
      })
    })
    await flushMicrotasks()
    // Drain one at a time; the pool may start a replacement after each.
    for (let i = 0; i < 5; i++) {
      gates.get(i).resolve()
      await flushMicrotasks()
    }
    await expect(pool).resolves.toEqual([0, 1, 2, 3, 4])
    expect(highWater).toBe(2)
  })

  it('never exceeds the limit with limit 3 and many more items', async () => {
    const gates = new Map()
    let inFlight = 0
    let highWater = 0
    const pool = asyncPool(3, [0, 1, 2, 3, 4, 5, 6, 7], (i) => {
      inFlight++
      highWater = Math.max(highWater, inFlight)
      const gate = deferred()
      gates.set(i, gate)
      return gate.promise.then(() => {
        inFlight--
        return i
      })
    })
    await flushMicrotasks()
    for (let i = 0; i < 8; i++) {
      gates.get(i).resolve()
      await flushMicrotasks()
    }
    await expect(pool).resolves.toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(highWater).toBe(3)
  })

  it('reuses a freed slot immediately — the 3rd item starts when the FIRST finishes, not in waves', async () => {
    const started = []
    const gates = [deferred(), deferred(), deferred()]
    const pool = asyncPool(2, [0, 1, 2], (i) => {
      started.push(i)
      return gates[i].promise
    })
    await flushMicrotasks()
    expect(started).toEqual([0, 1]) // limit reached, item 2 must wait

    gates[0].resolve('first done') // second in-flight worker (1) still pending
    await flushMicrotasks()
    expect(started).toEqual([0, 1, 2]) // slot reused immediately, not after the whole wave

    gates[1].resolve('b')
    gates[2].resolve('c')
    await expect(pool).resolves.toEqual(['first done', 'b', 'c'])
  })

  it('limit 1 runs strictly serially — each worker starts only after the previous settled', async () => {
    const log = []
    const results = await asyncPool(1, [0, 1, 2], async (i) => {
      log.push(`start-${i}`)
      await null // give an overlapping worker every chance to interleave
      await null
      log.push(`end-${i}`)
      return i
    })
    expect(log).toEqual(['start-0', 'end-0', 'start-1', 'end-1', 'start-2', 'end-2'])
    expect(results).toEqual([0, 1, 2])
  })
})

describe('asyncPool — lazy consumption', () => {
  it('consumes a generator lazily — pulls exactly one item per freed slot, never ahead', async () => {
    const yielded = []
    function* source() {
      for (let i = 0; i < 4; i++) {
        yielded.push(i)
        yield i
      }
    }
    const gates = [deferred(), deferred(), deferred(), deferred()]
    const pool = asyncPool(2, source(), (i) => gates[i].promise.then(() => i))
    await flushMicrotasks()
    expect(yielded).toEqual([0, 1]) // items 2 and 3 must NOT have been pulled yet

    gates[0].resolve()
    await flushMicrotasks()
    expect(yielded).toEqual([0, 1, 2]) // exactly one more pull for the freed slot

    gates[1].resolve()
    gates[2].resolve()
    gates[3].resolve()
    await expect(pool).resolves.toEqual([0, 1, 2, 3])
  })

  it('does not mutate the input iterable (a frozen array still processes)', async () => {
    const items = deepFreeze([1, 2, 3])
    await expect(asyncPool(2, items, (x) => x * 2)).resolves.toEqual([2, 4, 6])
  })
})

describe('asyncPool — fail-fast', () => {
  it('first rejection rejects the pool while others are in flight, and no new workers start', async () => {
    const boom = new Error('worker 1 exploded')
    const started = []
    const gates = [deferred(), deferred(), deferred(), deferred()]
    const pool = asyncPool(2, [0, 1, 2, 3], (i) => {
      started.push(i)
      return gates[i].promise
    })
    const caught = pool.catch((e) => e)
    await flushMicrotasks()
    expect(started).toEqual([0, 1])

    gates[1].reject(boom) // worker 0 is still pending
    expect(await caught).toBe(boom) // rejects promptly, without waiting for worker 0
    await flushMicrotasks()
    expect(started).toEqual([0, 1]) // the freed slot must NOT start item 2

    gates[0].resolve('too late') // in-flight survivor settles harmlessly (no unhandled)
    await flushMicrotasks()
  })

  it('rejects when the worker fails on the last item', async () => {
    const boom = new Error('last item failed')
    const pool = asyncPool(2, [0, 1, 2], async (i) => {
      if (i === 2) throw boom
      return i
    })
    await expect(pool).rejects.toBe(boom)
  })

  it('treats a synchronous throw from the worker like a rejection', async () => {
    const boom = new Error('sync throw')
    const pool = asyncPool(2, [0, 1], (i) => {
      if (i === 0) throw boom
      return i
    })
    await expect(pool).rejects.toBe(boom)
  })
})

describe('asyncPool — input validation', () => {
  it('throws a synchronous TypeError for an invalid limit (both exports)', () => {
    const worker = (x) => x
    for (const badLimit of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '2', null, undefined]) {
      expect(() => asyncPool(badLimit, [1], worker)).toThrow(TypeError)
      expect(() => asyncPoolSettled(badLimit, [1], worker)).toThrow(TypeError)
    }
  })

  it('does not throw for a valid positive-integer limit', () => {
    const worker = (x) => x
    expect(() => asyncPool(1, [1], worker)).not.toThrow()
    expect(() => asyncPool(100, [1], worker)).not.toThrow()
  })
})

describe('asyncPool — empty input', () => {
  it('resolves [] for empty items without ever invoking the worker', async () => {
    const worker = vi.fn()
    await expect(asyncPool(3, [], worker)).resolves.toEqual([])
    function* empty() {}
    await expect(asyncPoolSettled(3, empty(), worker)).resolves.toEqual([])
    expect(worker).not.toHaveBeenCalled()
  })
})

describe('asyncPoolSettled — never rejects, keeps consuming', () => {
  it('records mixed outcomes in input order and never rejects', async () => {
    const boom = new Error('item 1 failed')
    const outcomes = await asyncPoolSettled(2, [0, 1, 2], (i) => {
      if (i === 1) return Promise.reject(boom)
      return i * 100
    })
    expect(outcomes).toEqual([
      { status: 'fulfilled', value: 0 },
      { status: 'rejected', reason: boom },
      { status: 'fulfilled', value: 200 },
    ])
  })

  it('keeps consuming after a failure, still bounded', async () => {
    const started = []
    let inFlight = 0
    let highWater = 0
    const outcomes = await asyncPoolSettled(2, [0, 1, 2, 3], async (i) => {
      started.push(i)
      inFlight++
      highWater = Math.max(highWater, inFlight)
      await null
      inFlight--
      if (i === 0) throw new Error(`fail-${i}`)
      return i
    })
    expect(started).toEqual([0, 1, 2, 3]) // failure did not stop consumption
    expect(highWater).toBeLessThanOrEqual(2)
    expect(outcomes.map((o) => o.status)).toEqual([
      'rejected',
      'fulfilled',
      'fulfilled',
      'fulfilled',
    ])
  })

  it('records a synchronous throw and a last-item rejection', async () => {
    const syncBoom = new Error('sync')
    const lastBoom = new Error('last')
    const outcomes = await asyncPoolSettled(1, [0, 1, 2], (i) => {
      if (i === 0) throw syncBoom
      if (i === 2) return Promise.reject(lastBoom)
      return 'ok'
    })
    expect(outcomes).toEqual([
      { status: 'rejected', reason: syncBoom },
      { status: 'fulfilled', value: 'ok' },
      { status: 'rejected', reason: lastBoom },
    ])
  })
})
