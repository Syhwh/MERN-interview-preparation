/**
 * Numbers from `start` (inclusive) to `end` (exclusive), stepping by `step`.
 * Infinite when `end` is omitted (in the direction of `step`). Re-iterable:
 * every [Symbol.iterator]() call starts a fresh walk.
 *
 * @param {number} start
 * @param {number} [end]
 * @param {number} [step=1]
 * @returns {Iterable<number>}
 */
export function range(start, end, step = 1) {
  // Validate eagerly — a lazy body would surface this at some distant
  // consumption site instead of the call that made the mistake.
  if (!Number.isFinite(step) || step === 0) {
    throw new RangeError(`range step must be a nonzero finite number, got ${step}`)
  }
  const bound = end === undefined ? (step > 0 ? Infinity : -Infinity) : end
  return {
    *[Symbol.iterator]() {
      for (let value = start; step > 0 ? value < bound : value > bound; value += step) {
        yield value
      }
    },
  }
}

/**
 * Wrap any iterable in a lazy, chainable sequence.
 * See README.md for the full contract.
 *
 * @template T
 * @param {Iterable<T>} iterable
 * @returns {Seq<T>}
 */
export function seq(iterable) {
  return new Seq(iterable)
}

function assertCount(count, method) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`${method}(n) requires a non-negative integer, got ${count}`)
  }
}

/** True for values flatMap should flatten: iterable, but never a string. */
function isFlattenable(value) {
  return (
    value != null &&
    typeof value !== 'string' &&
    typeof value[Symbol.iterator] === 'function'
  )
}

/**
 * Each stage wraps its upstream Seq in a new Seq whose source object invokes
 * a fresh generator per [Symbol.iterator]() call. That single shape yields:
 * - laziness (generators run only when pulled),
 * - re-iterability whenever the ultimate source is re-iterable,
 * - automatic cleanup: `for...of` inside each stage closes the upstream
 *   iterator on break/return/throw, so return() propagates to the source.
 */
class Seq {
  #source

  constructor(source) {
    this.#source = source
  }

  [Symbol.iterator]() {
    return this.#source[Symbol.iterator]()
  }

  map(fn) {
    const upstream = this
    return new Seq({
      *[Symbol.iterator]() {
        for (const value of upstream) yield fn(value)
      },
    })
  }

  filter(predicate) {
    const upstream = this
    return new Seq({
      *[Symbol.iterator]() {
        for (const value of upstream) {
          if (predicate(value)) yield value
        }
      },
    })
  }

  take(count) {
    assertCount(count, 'take')
    const upstream = this
    return new Seq({
      *[Symbol.iterator]() {
        if (count === 0) return // never even open the upstream iterator
        let remaining = count
        for (const value of upstream) {
          yield value
          // Stop by `return`, not by pulling one extra element: the for...of
          // cleanup closes the upstream iterator (finally blocks run).
          if (--remaining === 0) return
        }
      },
    })
  }

  drop(count) {
    assertCount(count, 'drop')
    const upstream = this
    return new Seq({
      *[Symbol.iterator]() {
        let remaining = count
        for (const value of upstream) {
          if (remaining > 0) {
            remaining--
            continue
          }
          yield value
        }
      },
    })
  }

  flatMap(fn) {
    const upstream = this
    return new Seq({
      *[Symbol.iterator]() {
        for (const value of upstream) {
          const mapped = fn(value)
          if (isFlattenable(mapped)) yield* mapped
          else yield mapped
        }
      },
    })
  }

  toArray() {
    return [...this]
  }

  reduce(reducer, ...seed) {
    let hasAccumulator = seed.length > 0
    let accumulator = seed[0]
    for (const value of this) {
      if (hasAccumulator) {
        accumulator = reducer(accumulator, value)
      } else {
        accumulator = value
        hasAccumulator = true
      }
    }
    if (!hasAccumulator) {
      throw new TypeError('reduce of an empty sequence with no initial value')
    }
    return accumulator
  }

  first() {
    const iterator = this[Symbol.iterator]()
    try {
      const { done, value } = iterator.next()
      return done ? undefined : value
    } finally {
      // We abandon the iterator after one pull — close it so the whole chain
      // (down to a source generator's finally) gets to clean up.
      iterator.return?.()
    }
  }
}
