/**
 * Yield start, start+step, ... up to (not including) end. Negative step counts down.
 * @param {number} start
 * @param {number} end
 * @param {number} [step]
 * @returns {Generator<number>}
 */
export function* range(start, end, step = 1) {
  if (step === 0) {
    throw new RangeError('step must not be zero')
  }
  if (step > 0) {
    for (let n = start; n < end; n += step) yield n
  } else {
    for (let n = start; n > end; n += step) yield n
  }
}

/**
 * Yield arrays pairing the i-th element of each iterable; stop at the shortest.
 * @param {...Iterable<unknown>} iterables
 * @returns {Generator<unknown[]>}
 */
export function* zip(...iterables) {
  if (iterables.length === 0) return
  // One iterator per source, advanced in lockstep.
  const iterators = iterables.map((it) => it[Symbol.iterator]())
  while (true) {
    const results = iterators.map((it) => it.next())
    // Stop the instant any source is exhausted → length of the shortest.
    if (results.some((r) => r.done)) return
    yield results.map((r) => r.value)
  }
}

/**
 * Yield [index, value] pairs, indices counting up from `start`.
 * @template T
 * @param {Iterable<T>} iterable
 * @param {number} [start]
 * @returns {Generator<[number, T]>}
 */
export function* enumerate(iterable, start = 0) {
  let index = start
  for (const value of iterable) {
    yield [index++, value]
  }
}

/**
 * Yield consecutive arrays of length `size` (last may be shorter). size must be >= 1.
 * @template T
 * @param {Iterable<T>} iterable
 * @param {number} size
 * @returns {Generator<T[]>}
 */
export function* chunk(iterable, size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError('size must be an integer >= 1')
  }
  let buffer = []
  for (const value of iterable) {
    buffer.push(value)
    if (buffer.length === size) {
      yield buffer
      buffer = []
    }
  }
  // Flush the trailing partial chunk, if any.
  if (buffer.length > 0) yield buffer
}
