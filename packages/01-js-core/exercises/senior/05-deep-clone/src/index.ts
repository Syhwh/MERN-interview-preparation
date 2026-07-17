// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Deep-clone `value`: a structurally identical copy sharing no mutable state
 * with the original. Preserves prototypes, cycles, shared-reference identity,
 * sparse-array holes, and the built-in container types (Date, RegExp, Map,
 * Set, TypedArrays, ArrayBuffer). Functions are returned by reference.
 *
 * `structuredClone` and JSON round-trips are forbidden — see README.md for
 * the full contract.
 */
export function deepClone<T>(value: T): T {
  void value
  throw new Error('Not implemented')
}
