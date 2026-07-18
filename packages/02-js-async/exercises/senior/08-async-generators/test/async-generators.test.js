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

/** An async source that records when its finally block (cleanup) runs. */
function trackedSource(values, log, tag = 'src') {
  return (async function* () {
    try {
      for (const v of values) yield v
    } finally {
      log.push(tag)
    }
  })()
}

describe('paginate — lazy cursor pagination', () => {
  it('yields items one at a time across pages, stopping on nextCursor null', async () => {
    const { fetchPage, calls } = pagedApi({
      undefined: { items: [1, 2], nextCursor: 'p2' },
      p2: { items: [3, 4], nextCursor: 'p3' },
      p3: { items: [5], nextCursor: null },
    })
    expect(await collect(paginate(fetchPage))).toEqual([1, 2, 3, 4, 5])
    expect(calls).toEqual([undefined, 'p2', 'p3']) // exactly the pages needed
  })

  it('handles a single-page result with exactly one fetch', async () => {
    const { fetchPage, calls } = pagedApi({
      undefined: { items: [1, 2, 3], nextCursor: null },
    })
    expect(await collect(paginate(fetchPage))).toEqual([1, 2, 3])
    expect(calls).toEqual([undefined])
  })

  it('continues past empty pages (empty first, empty middle) with non-null cursors', async () => {
    const { fetchPage } = pagedApi({
      undefined: { items: [], nextCursor: 'p2' }, // empty first page
      p2: { items: [1, 2], nextCursor: 'p3' },
      p3: { items: [], nextCursor: 'p4' }, // empty middle page
      p4: { items: [3], nextCursor: null },
    })
    expect(await collect(paginate(fetchPage))).toEqual([1, 2, 3])
  })

  it('is lazy: breaking after page 1 never fetches page 2', async () => {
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

  it('fetches page N+1 only after page N is fully consumed (pull-driven)', async () => {
    const { fetchPage, calls } = pagedApi({
      undefined: { items: [1, 2], nextCursor: 'p2' },
      p2: { items: [3], nextCursor: null },
    })
    const it = paginate(fetchPage)
    expect((await it.next()).value).toBe(1)
    expect(calls).toEqual([undefined]) // still on page 1
    expect((await it.next()).value).toBe(2)
    expect(calls).toEqual([undefined]) // page 1 not yet exhausted → no new fetch
    expect((await it.next()).value).toBe(3)
    expect(calls).toEqual([undefined, 'p2']) // page 2 fetched only now
    await it.return?.()
  })
})

describe('mapAsync / filterAsync — transforms', () => {
  it('mapAsync transforms each value; fn may be async', async () => {
    expect(await collect(mapAsync([1, 2, 3], async (n) => n * 2))).toEqual([
      2, 4, 6,
    ])
  })

  it('mapAsync works with a sync fn over a sync iterable', async () => {
    expect(await collect(mapAsync([1, 2, 3], (n) => `#${n}`))).toEqual([
      '#1',
      '#2',
      '#3',
    ])
  })

  it('mapAsync works over an async iterable source', async () => {
    async function* src() {
      yield 1
      yield 2
    }
    expect(await collect(mapAsync(src(), (n) => n + 10))).toEqual([11, 12])
  })

  it('filterAsync keeps values where predicate holds; predicate may be async', async () => {
    const evens = filterAsync([1, 2, 3, 4, 5, 6], async (n) => n % 2 === 0)
    expect(await collect(evens)).toEqual([2, 4, 6])
  })

  it('filterAsync works with a sync predicate', async () => {
    const evens = filterAsync([1, 2, 3, 4], (n) => n % 2 === 0)
    expect(await collect(evens)).toEqual([2, 4])
  })

  it('map and filter compose over a sync iterable', async () => {
    const pipeline = mapAsync(
      filterAsync([1, 2, 3, 4], (n) => n % 2 === 0),
      async (n) => n * 10,
    )
    expect(await collect(pipeline)).toEqual([20, 40])
  })

  it('an empty source yields nothing', async () => {
    expect(await collect(mapAsync([], (n) => n))).toEqual([])
    expect(await collect(filterAsync([], () => true))).toEqual([])
  })
})

describe('takeAsync — bounded consumption & cleanup', () => {
  it('yields at most the first n values of an infinite source', async () => {
    async function* naturals() {
      let i = 1
      while (true) yield i++
    }
    expect(await collect(takeAsync(naturals(), 3))).toEqual([1, 2, 3])
  })

  it('calls the source return() so its finally runs (early stop at n)', async () => {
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

  it('n <= 0 (negative) yields nothing and still cleans up', async () => {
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
    expect(await collect(takeAsync(source, -3))).toEqual([])
    expect(returned).toBe(true)
  })

  it('n larger than the source yields everything with no error (sync iterable without return())', async () => {
    expect(await collect(takeAsync([1, 2], 10))).toEqual([1, 2])
  })

  it('breaking mid-source triggers the source cleanup', async () => {
    const log = []
    const src = trackedSource([0, 1, 2, 3], log)
    const out = []
    for await (const v of takeAsync(src, 100)) {
      out.push(v)
      if (v === 1) break
    }
    expect(out).toEqual([0, 1])
    expect(log).toEqual(['src'])
  })
})

describe('merge — concurrent interleave in settlement order', () => {
  it('yields values from multiple sources until all complete', async () => {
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

  it('yields in settlement order, not declaration order (deferred-controlled)', async () => {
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

  it('tolerates empty sources among non-empty ones', async () => {
    async function* empty() {}
    async function* one() {
      yield 'x'
    }
    expect(await collect(merge(empty(), one(), empty()))).toEqual(['x'])
  })

  it('with no sources completes immediately (empty)', async () => {
    expect(await collect(merge())).toEqual([])
  })

  it('with all-empty sources completes empty', async () => {
    async function* empty() {}
    expect(await collect(merge(empty(), empty()))).toEqual([])
  })
})

describe('merge — error path & cleanup', () => {
  it('propagates a source error AFTER cleaning up the still-active siblings', async () => {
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
})

describe('early-termination propagation', () => {
  it('breaking out of mapAsync propagates return() to the source', async () => {
    const log = []
    const mapped = mapAsync(trackedSource([1, 2, 3], log), (n) => n)
    for await (const v of mapped) {
      if (v === 1) break
    }
    expect(log).toEqual(['src'])
  })

  it('breaking out of filterAsync propagates return() to the source', async () => {
    const log = []
    const filtered = filterAsync(trackedSource([1, 2, 3], log), () => true)
    for await (const v of filtered) {
      if (v === 1) break
    }
    expect(log).toEqual(['src'])
  })
})

describe('errors surface through the transforms with source cleanup', () => {
  it('mapAsync rejects when fn throws, and the source is cleaned up', async () => {
    const log = []
    const src = trackedSource([1, 2, 3], log)
    await expect(
      collect(
        mapAsync(src, (n) => {
          if (n === 2) throw new Error('map boom')
          return n
        }),
      ),
    ).rejects.toThrow('map boom')
    expect(log).toEqual(['src']) // finally ran on the source
  })

  it('filterAsync rejects when the predicate throws, and the source is cleaned up', async () => {
    const log = []
    const src = trackedSource([1, 2, 3], log)
    await expect(
      collect(
        filterAsync(src, (n) => {
          if (n === 2) throw new Error('pred boom')
          return true
        }),
      ),
    ).rejects.toThrow('pred boom')
    expect(log).toEqual(['src'])
  })
})

describe('laziness', () => {
  it('constructing a combinator does no work until it is pulled', async () => {
    const fetchPage = vi.fn(async () => ({ items: [1], nextCursor: null }))
    const predicate = vi.fn(() => true)
    const gen = paginate(fetchPage)
    const filtered = filterAsync([1, 2, 3], predicate)
    // Constructed but not iterated → nothing invoked yet.
    expect(fetchPage).not.toHaveBeenCalled()
    expect(predicate).not.toHaveBeenCalled()
    // Now pull — the work runs.
    expect(await collect(gen)).toEqual([1])
    expect(await collect(filtered)).toEqual([1, 2, 3])
    expect(fetchPage).toHaveBeenCalledTimes(1)
    expect(predicate).toHaveBeenCalledTimes(3)
  })
})
