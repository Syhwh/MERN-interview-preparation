/**
 * The first element type of a non-empty tuple. A single `infer` in a conditional
 * captures the head; an empty tuple has no head, so it resolves to `never`.
 */
export type Head<T extends readonly unknown[]> = T extends readonly [infer H, ...unknown[]] ? H : never

/**
 * Everything after the first element of a tuple, as a tuple. `infer Rest` after a
 * leading `unknown` captures the tail; an empty tuple yields `[]`.
 */
export type Tail<T extends readonly unknown[]> = T extends readonly [unknown, ...infer Rest] ? Rest : []

/**
 * Pair up two arrays element-by-element, stopping at the shorter length so no pair
 * ever contains a hole.
 */
export function zip<A, B>(a: readonly A[], b: readonly B[]): [A, B][] {
  const length = Math.min(a.length, b.length)
  const result: [A, B][] = []
  for (let i = 0; i < length; i++) {
    // i < length <= both lengths, so both reads are in-bounds; the cast tells the
    // compiler what the loop bound already guarantees (index reads are A|B|undefined).
    result.push([a[i] as A, b[i] as B])
  }
  return result
}

/**
 * Sum any number of arguments. The rest parameter collects them into a `number[]`.
 */
export function sum(...nums: number[]): number {
  return nums.reduce((total, n) => total + n, 0)
}

/**
 * Return the first element, or `undefined` when the array is empty (index read is
 * already `T | undefined` under `noUncheckedIndexedAccess`).
 */
export function head<T>(arr: readonly T[]): T | undefined {
  return arr[0]
}

/**
 * Return a fresh array of everything after the first element; `slice` never mutates.
 */
export function tail<T>(arr: readonly T[]): T[] {
  return arr.slice(1)
}
