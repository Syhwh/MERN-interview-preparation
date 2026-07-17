import { describe, expect, it, vi } from 'vitest'
import {
  filterAsync,
  mapAsync,
  merge,
  paginate,
  takeAsync,
} from '../src/index.js'

/** A promise you settle from the outside — for controlling merge interleaving. */
function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Collect an async iterable into an array. */
async function collect(iterable) {
  const out = []
  for await (const v of iterable) out.push(v)
  return out
}

/** Build a fetchPage from a cursor→page table, logging every call. */
function pagedApi(pages) {
  const calls = []
  const fetchPage = async (cursor) => {
    calls.push(cursor)
    return pages[cursor === undefined ? 'undefined' : cursor]
  }
  return { fetchPage, calls }
}

describe('async generators — normal cases', () => {
  it('paginate yields items one at a time across pages', async () => {
    const { fetchPage } = pagedApi({
      undefined: { items: [1, 2], nextCursor: 'p2' },
      p2: { items: [3, 4], nextCursor: 'p3' },
      p3: { items: [5], nextCursor: null },
    })
    expect(await collect(paginate(fetchPage))).toEqual([1, 2, 3, 4, 5])
  })

  it('paginate handles a single-page result', async () => {
    const { fetchPage, calls } = pagedApi({
      undefined: { items: [1, 2, 3], nextCursor: null },
    })
    expect(await collect(paginate(fetchPage))).toEqual([1, 2, 3])
    expect(calls).toEqual([undefined]) // exactly one fetch
  })

  it('mapAsync transforms each value; fn may be async', async () => {
    const doubled = mapAsync([1, 2, 3], async (n) => n * 2)
    expect(await collect(doubled)).toEqual([2, 4, 6])
  })

  it('mapAsync works with a sync fn too', async () => {
    const strings = mapAsync([1, 2, 3], (n) => `#${n}`)
    expect(await collect(strings)).toEqual(['#1', '#2', '#3'])
  })

  it('filterAsync keeps values where predicate holds; predicate may be async', async () => {
    const evens = filterAsync([1, 2, 3, 4, 5, 6], async (n) => n % 2 === 0)
    expect(await collect(evens)).toEqual([2, 4, 6])
  })

  it('map and filter compose over a sync iterable', async () => {
    const pipeline = mapAsync(
      filterAsync([1, 2, 3, 4], (n) => n % 2 === 0),
      async (n) => n * 10,
    )
    expect(await collect(pipeline)).toEqual([20, 40])
  })

  it('takeAsync yields at most the first n values', async () => {
    async function* naturals() {
      let i = 1
      while (true) yield i++
    }
    expect(await collect(takeAsync(naturals(), 3))).toEqual([1, 2, 3])
  })

  it('merge yields values from multiple sources until all complete', async () => {
    async function* a() {
      yield 'a1'
      yield 'a2'
    }
    async function* b() {
      yield 'b1'
    }
    const merged = await collect(merge(a(), b()))
    expect(new Set(merged)).toEqual(new Set(['a1', 'a2', 'b1']))
    expect(merged).toHaveLength(3)
  })
})

describe('async generators — edge cases', () => {
  it('paginate continues past an empty page (non-null cursor)', async () => {
    const { fetchPage } = pagedApi({
      undefined: { items: [], nextCursor: 'p2' }, // empty first page
      p2: { items: [1, 2], nextCursor: 'p3' },
      p3: { items: [], nextCursor: 'p4' }, // empty middle page
      p4: { items: [3], nextCursor: null },
    })
    expect(await collect(paginate(fetchPage))).toEqual([1, 2, 3])
  })

  it('paginate is lazy: breaking after page 1 never fetches page 2', async () => {
    const { fetchPage, calls } = pagedApi({
      undefined: { items: [1, 2], nextCursor: 'p2' },
      p2: { items: [3, 4], nextCursor: null },
    })
    const out = []
    for await (const n of paginate(fetchPage)) {
      out.push(n)
      if (out.length === 2) break // consumed all of page 1, then stop
    }
    expect(out).toEqual([1, 2])
    expect(calls).toEqual([undefined]) // page 2 (cursor 'p2') never requested
  })

  it('takeAsync calls the source return() so its finally runs (early stop at n)', async () => {
    let cleanedUp = false
    async function* source() {
      try {
        let i = 0
        while (true) yield i++
      } finally {
        cleanedUp = true
      }
    }
    const out = await collect(takeAsync(source(), 2))
    expect(out).toEqual([0, 1])
    expect(cleanedUp).toBe(true)
  })

  it('takeAsync(source, 0) yields nothing but still calls the source return()', async () => {
    let returned = false
    const source = {
      [Symbol.asyncIterator]() {
        return {
          next: async () => ({ value: 1, done: false }),
          return: async () => {
            returned = true
            return { value: undefined, done: true }
          },
        }
      },
    }
    expect(await collect(takeAsync(source, 0))).toEqual([])
    expect(returned).toBe(true)
  })

  it('takeAsync with n larger than the source yields everything, no error', async () => {
    expect(await collect(takeAsync([1, 2], 10))).toEqual([1, 2])
  })

  it('breaking out of a combinator propagates return() to the source', async () => {
    let cleanedUp = false
    async function* source() {
      try {
        yield 1
        yield 2
        yield 3
      } finally {
        cleanedUp = true
      }
    }
    const mapped = mapAsync(source(), (n) => n)
    for await (const v of mapped) {
      if (v === 1) break
    }
    expect(cleanedUp).toBe(true)
  })

  it('merge yields in settlement order (deferred-controlled interleaving)', async () => {
    const a1 = deferred()
    const a2 = deferred()
    const b1 = deferred()
    async function* a() {
      yield await a1.promise
      yield await a2.promise
    }
    async function* b() {
      yield await b1.promise
    }
    const out = []
    const consumer = (async () => {
      for await (const v of merge(a(), b())) out.push(v)
    })()

    // Force a settlement order that is NOT the source declaration order.
    b1.resolve('b1')
    await Promise.resolve()
    a1.resolve('a1')
    await Promise.resolve()
    a2.resolve('a2')
    await consumer
    expect(out).toEqual(['b1', 'a1', 'a2'])
  })

  it('merge tolerates an empty source among non-empty ones', async () => {
    async function* empty() {}
    async function* one() {
      yield 'x'
    }
    expect(await collect(merge(empty(), one(), empty()))).toEqual(['x'])
  })

  it('merge propagates a source error AFTER cleaning up the siblings', async () => {
    let siblingCleaned = false
    const gate = deferred()
    async function* thrower() {
      yield 'ok'
      throw new Error('source boom')
    }
    async function* sibling() {
      try {
        yield 'sib'
        await gate.promise // parks here; must be cleaned up on the error path
        yield 'never'
      } finally {
        siblingCleaned = true
      }
    }
    await expect(collect(merge(thrower(), sibling()))).rejects.toThrow(
      'source boom',
    )
    expect(siblingCleaned).toBe(true)
  })

  it('breaking out of merge cleans up all remaining sources', async () => {
    const cleaned = []
    function makeSource(tag) {
      return (async function* () {
        try {
          let i = 0
          while (true) yield `${tag}${i++}`
        } finally {
          cleaned.push(tag)
        }
      })()
    }
    const merged = merge(makeSource('a'), makeSource('b'))
    let taken = 0
    for await (const _ of merged) {
      taken += 1
      if (taken === 2) break
    }
    expect(new Set(cleaned)).toEqual(new Set(['a', 'b']))
  })

  it('combinators are lazy: constructing one does no work until pulled', async () => {
    const fetchPage = vi.fn(async () => ({ items: [1], nextCursor: null }))
    const predicate = vi.fn(() => true)
    const gen = paginate(fetchPage)
    const filtered = filterAsync([1, 2, 3], predicate)
    // Constructed but not iterated → nothing invoked yet.
    expect(fetchPage).not.toHaveBeenCalled()
    expect(predicate).not.toHaveBeenCalled()
    // Now pull — the work runs (and, on the stub, throws Not implemented).
    expect(await collect(gen)).toEqual([1])
    expect(await collect(filtered)).toEqual([1, 2, 3])
    expect(fetchPage).toHaveBeenCalledTimes(1)
    expect(predicate).toHaveBeenCalledTimes(3)
  })
})
