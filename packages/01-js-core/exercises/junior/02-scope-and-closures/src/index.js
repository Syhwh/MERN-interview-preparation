// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A fresh counter. The returned function keeps its OWN private count (starting at `start`);
 * calling it adds 1 and returns the new value. Separate `makeCounter` calls must not share
 * state.
 *
 * @param {number} [start]
 * @returns {() => number}
 */
export function makeCounter(start = 0) {
  // TODO: declare a `count` variable HERE (so each counter gets its own), then return a
  // function that increments it and returns the new value.
  throw new Error('Not implemented')
}

/**
 * Wraps `fn` so it runs at most once. The first call invokes `fn` (forwarding its
 * arguments) and remembers the result; later calls return that cached result without
 * calling `fn` again. The cached value is returned even when it is `undefined`.
 *
 * @template {unknown[]} A
 * @template R
 * @param {(...args: A) => R} fn
 * @returns {(...args: A) => R}
 */
export function once(fn) {
  // TODO: keep a `called` flag and a `result` slot in this scope; run `fn` only while
  // `called` is false. Use the flag (not `result === undefined`) to decide.
  throw new Error('Not implemented')
}

/**
 * An array of `count` functions. The function at position `i` returns `i` (0-based).
 *
 * @param {number} count
 * @returns {Array<() => number>}
 */
export function makeIndexReporters(count) {
  // TODO: build `count` functions. Mind the loop binding — use `let` so each closure
  // captures its own index rather than the final one.
  throw new Error('Not implemented')
}
