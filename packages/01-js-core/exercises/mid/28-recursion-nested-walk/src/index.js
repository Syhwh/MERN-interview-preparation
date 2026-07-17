// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Recursive nested-object walks. See README.md for the full contract.
 * Inputs are assumed acyclic. Paths are dot-joined keys/indices, e.g. 'a.b.0.c'.
 */

/**
 * Every leaf as a [path, value] pair, in depth-first document order.
 *
 * @param {object} obj
 * @returns {Array<[string, unknown]>}
 */
export function deepEntries(obj) {
  throw new Error('Not implemented')
}

/**
 * A new structure of the same shape with every leaf replaced by fn(leafValue, path).
 * Arrays stay arrays, objects stay objects; the input is never mutated.
 *
 * @param {object} obj
 * @param {(leaf: unknown, path: string) => unknown} fn
 * @returns {unknown}
 */
export function deepMap(obj, fn) {
  throw new Error('Not implemented')
}

/**
 * The first path (DFS order) whose leaf satisfies predicate, via a short-circuiting
 * recursive search. Returns null when no leaf matches.
 *
 * @param {object} obj
 * @param {(leaf: unknown) => boolean} predicate
 * @returns {string | null}
 */
export function findPath(obj, predicate) {
  throw new Error('Not implemented')
}

/**
 * A flat object mapping each leaf's dotted path to its value, e.g. { 'a.b.0.c': 1 }.
 *
 * @param {object} obj
 * @returns {Record<string, unknown>}
 */
export function flatten(obj) {
  throw new Error('Not implemented')
}
