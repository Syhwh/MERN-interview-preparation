/**
 * Async generators & streaming combinators. See README.md for the full contract.
 */

/** Normalize any sync or async iterable to an async iterator. */
function toAsyncIterator(source) {
  if (source[Symbol.asyncIterator]) return source[Symbol.asyncIterator]()
  const sync = source[Symbol.iterator]()
  // Wrap a sync iterator so `next`/`return` present the async-iterator shape.
  return {
    next: (value) => Promise.resolve(sync.next(value)),
    return: (value) =>
      Promise.resolve(sync.return ? sync.return(value) : { value, done: true }),
    [Symbol.asyncIterator]() {
      return this
    },
  }
}

export async function* paginate(fetchPage) {
  let cursor // first page gets undefined
  while (true) {
    const { items, nextCursor } = await fetchPage(cursor)
    // Yielding one at a time; an empty page just contributes nothing and we
    // fall through to the next cursor rather than stopping.
    yield* items
    if (nextCursor === null) return
    cursor = nextCursor
  }
}

export async function* mapAsync(source, fn) {
  // `for await...of` runs the source's return() when this generator is torn
  // down (consumer break, or the runtime finishing us) — cleanup for free.
  for await (const value of source) {
    yield await fn(value)
  }
}

export async function* filterAsync(source, predicate) {
  for await (const value of source) {
    if (await predicate(value)) yield value
  }
}

export async function* takeAsync(source, n) {
  const iterator = toAsyncIterator(source)
  let count = 0
  try {
    while (count < n) {
      const { value, done } = await iterator.next()
      if (done) return
      count += 1
      yield value
    }
  } finally {
    // Reaching n is OUR early stop (the for-await protocol wouldn't run for a
    // source we hold by hand), and a consumer break lands here too. Either way
    // give the source a chance to run its finally.
    await iterator.return?.()
  }
}

export async function* merge(...sources) {
  const iterators = sources.map(toAsyncIterator)
  // Map each still-active iterator to its in-flight next() promise, tagged with
  // its owner so the race winner tells us which one to advance.
  const pending = new Map()
  for (const iterator of iterators) {
    pending.set(iterator, next(iterator))
  }

  function next(iterator) {
    return iterator.next().then((result) => ({ iterator, result }))
  }

  async function cleanup() {
    // Cancel every iterator still in flight, swallowing cleanup errors so they
    // don't mask the original outcome.
    await Promise.allSettled(
      [...pending.keys()].map((iterator) => iterator.return?.()),
    )
    pending.clear()
  }

  try {
    while (pending.size > 0) {
      const { iterator, result } = await Promise.race(pending.values())
      if (result.done) {
        pending.delete(iterator)
        continue
      }
      // Re-arm this iterator BEFORE yielding so concurrency is preserved: all
      // sources keep advancing while the consumer processes this value.
      pending.set(iterator, next(iterator))
      yield result.value
    }
  } finally {
    // Consumer break, a source throwing (rejection surfaces from the race), or
    // normal completion all land here; only the first two leave work pending.
    await cleanup()
  }
}
