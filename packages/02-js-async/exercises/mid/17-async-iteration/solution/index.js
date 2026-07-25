const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function assertAsyncIterable(source, label) {
  if (source == null || typeof source[Symbol.asyncIterator] !== 'function') {
    throw new TypeError(`${label}: expected an async iterable (Symbol.asyncIterator)`)
  }
}

/**
 * Sync generator over the half-open integer range [start, end).
 * See README.md for the full contract.
 */
export function* range(start, end) {
  // Generator bodies are lazy: this validation fires when iteration begins,
  // not when range() is called.
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    throw new TypeError('range: start and end must be integers')
  }
  for (let i = start; i < end; i++) yield i
}

/**
 * Async generator that yields each value of `values` after a `delayMs` delay.
 * The delay precedes each yield, so consumers see one value per `delayMs` tick.
 */
export async function* asyncFrom(values, delayMs = 0) {
  if (values == null || typeof values[Symbol.iterator] !== 'function') {
    throw new TypeError('asyncFrom: values must be a sync iterable')
  }
  if (!Number.isInteger(delayMs) || delayMs < 0) {
    throw new TypeError('asyncFrom: delayMs must be a non-negative integer')
  }
  for (const value of values) {
    await sleep(delayMs)
    yield value
  }
}

/**
 * Drain an async iterable into an array via `for await...of`.
 * Regular async function, so invalid input rejects (rather than throwing sync).
 */
export async function collect(asyncIterable) {
  assertAsyncIterable(asyncIterable, 'collect')
  const out = []
  for await (const value of asyncIterable) out.push(value)
  return out
}

/**
 * Lazily map an async iterable through a synchronous `fn`. Pulling one value
 * from the result pulls exactly one value from the source — no read-ahead.
 */
export async function* mapAsync(asyncIterable, fn) {
  assertAsyncIterable(asyncIterable, 'mapAsync')
  if (typeof fn !== 'function') {
    throw new TypeError('mapAsync: fn must be a function')
  }
  // for await drives the source one .next() at a time and, on early break,
  // propagates return() to it — the map stays a pure 1:1 passthrough.
  for await (const value of asyncIterable) {
    yield fn(value)
  }
}

/**
 * Yield the first `n` values of an async iterable, then stop and CLOSE the
 * source by calling its `return()` (if present) so it can run cleanup.
 */
export async function* take(asyncIterable, n) {
  assertAsyncIterable(asyncIterable, 'take')
  if (!Number.isInteger(n) || n < 0) {
    throw new TypeError('take: n must be a non-negative integer')
  }
  if (n === 0) return // nothing to take, and we never opened the source

  const it = asyncIterable[Symbol.asyncIterator]()
  try {
    let count = 0
    while (count < n) {
      const { value, done } = await it.next()
      if (done) return // source exhausted before n — finally still closes it
      count++
      yield value
    }
  } finally {
    // Reached n (or the consumer broke out): tell the source we're done so its
    // try/finally can release resources. return() is optional on the protocol.
    if (typeof it.return === 'function') await it.return()
  }
}
