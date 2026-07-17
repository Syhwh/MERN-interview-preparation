/**
 * Wrap `fn` so concurrent calls sharing the same key reuse a single in-flight promise.
 * See README.md for the full contract.
 */
export function singleFlight(fn, keyFn = (...args) => args[0]) {
  /** @type {Map<unknown, Promise<unknown>>} */
  const inflight = new Map()

  return function (...args) {
    const key = keyFn.apply(this, args)

    const existing = inflight.get(key)
    if (existing) return existing

    // Invoke fn once and cache its promise. The async IIFE normalizes a synchronous
    // throw into a rejection, so the cache-clearing path below always runs.
    const promise = (async () => fn.apply(this, args))()
    inflight.set(key, promise)

    const clear = () => {
      // Guard against clearing a newer entry that reused this key after we settled.
      if (inflight.get(key) === promise) inflight.delete(key)
    }
    // Clear on BOTH outcomes: rejections must not be cached (next call retries).
    promise.then(clear, clear)

    return promise
  }
}
