/**
 * Serializes one argument into a collision-safe key fragment. For primitives this
 * implements SameValueZero: `String(NaN) === 'NaN'` (self-equal) and
 * `String(-0) === '0'` (so +0 and -0 share a key). Object/function args collapse to a
 * shared tag. Symbols receive stable identity ids within one memoized function.
 */
function keyPart(arg, symbolIds, nextSymbolId) {
  switch (typeof arg) {
    case 'undefined':
      return 'undef'
    case 'boolean':
      return `bool:${arg}`
    case 'number':
      return `num:${arg}`
    case 'bigint':
      return `big:${arg}`
    case 'string':
      // JSON.stringify escapes the joiner character, preventing collisions.
      return `str:${JSON.stringify(arg)}`
    case 'symbol':
      if (!symbolIds.has(arg)) symbolIds.set(arg, nextSymbolId())
      return `sym:${symbolIds.get(arg)}`
    default:
      // object (incl. null) and function
      return arg === null ? 'null' : 'ref'
  }
}

/**
 * Memoize `fn` with lazy TTL expiry and custom key resolution.
 * See README.md for the full contract.
 */
export function memoize(fn, options = {}) {
  const { ttlMs = Infinity, resolver } = options
  /** @type {Map<unknown, { value: unknown, expiresAt: number }>} */
  const cache = new Map()
  const symbolIds = new Map()
  let nextSymbolId = 0

  function keyFor(thisArg, args) {
    return resolver
      ? resolver.apply(thisArg, args)
      : args
          .map((arg) => keyPart(arg, symbolIds, () => nextSymbolId++))
          .join(' ')
  }

  function memoized(...args) {
    const key = keyFor(this, args)
    const now = Date.now()

    const hit = cache.get(key)
    // `now < expiresAt` means age < ttlMs; at exactly ttlMs the entry is stale.
    if (hit !== undefined && now < hit.expiresAt) {
      return hit.value
    }

    // Invoke BEFORE caching: a synchronous throw stores nothing (and leaves any
    // stale entry in place, which the next successful call overwrites).
    const value = fn.apply(this, args)
    cache.set(key, {
      value,
      expiresAt: ttlMs === Infinity ? Infinity : now + ttlMs,
    })
    return value
  }

  memoized.clear = () => {
    cache.clear()
    symbolIds.clear()
    nextSymbolId = 0
  }
  memoized.delete = function (...args) {
    return cache.delete(keyFor(this, args))
  }
  Object.defineProperty(memoized, 'size', {
    get: () => cache.size,
  })

  return memoized
}
