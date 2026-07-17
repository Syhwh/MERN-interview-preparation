// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Recursive nested-object walks. See README.md for the full contract.
 * Inputs are assumed acyclic. Paths are dot-joined keys/indices, e.g. 'a.b.0.c'.
 */

/** Every leaf as a [path, value] pair, in depth-first document order. */
export function deepEntries(obj: object): Array<[string, unknown]> {
  void obj
  throw new Error('Not implemented')
}

/**
 * A new structure of the same shape with every leaf replaced by fn(leaf, path).
 * Arrays stay arrays, objects stay objects; the input is never mutated.
 */
export function deepMap(
  obj: object,
  fn: (leaf: unknown, path: string) => unknown,
): unknown {
  void obj
  void fn
  throw new Error('Not implemented')
}

/**
 * The first path (DFS order) whose leaf satisfies predicate, via a short-circuiting
 * recursive search. Returns null when no leaf matches.
 */
export function findPath(
  obj: object,
  predicate: (leaf: unknown) => boolean,
): string | null {
  void obj
  void predicate
  throw new Error('Not implemented')
}

/** A flat object mapping each leaf's dotted path to its value, e.g. { 'a.b.0.c': 1 }. */
export function flatten(obj: object): Record<string, unknown> {
  void obj
  throw new Error('Not implemented')
}
