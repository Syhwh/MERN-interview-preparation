// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * WeakMap / WeakSet helpers. See README.md for the full contract.
 */

export interface PrivateStore {
  set(obj: object, data: unknown): void
  get(obj: object): unknown
  has(obj: object): boolean
}

export interface VisitedTracker {
  markVisited(obj: object): void
  wasVisited(obj: object): boolean
}

/** A private per-object data store backed by a WeakMap. */
export function createPrivateStore(): PrivateStore {
  throw new Error('Not implemented')
}

/** Memoize a single-object-argument function, caching results per object identity. */
export function memoizeByObject<T>(fn: (obj: object) => T): (obj: object) => T {
  void fn
  throw new Error('Not implemented')
}

/** A visited-object tracker backed by a WeakSet. */
export function createVisitedTracker(): VisitedTracker {
  throw new Error('Not implemented')
}
