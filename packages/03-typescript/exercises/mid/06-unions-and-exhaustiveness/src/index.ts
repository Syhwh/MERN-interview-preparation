/**
 * A discriminated union of shapes, tagged by `kind`.
 */
export type Shape =
  | { kind: 'circle'; r: number }
  | { kind: 'square'; side: number }
  | { kind: 'triangle'; base: number; height: number }

/**
 * Compute the area of a shape. Switch on `kind` and handle every variant; use an
 * `assertNever` default so a newly-added variant becomes a compile error here.
 */
export function area(s: Shape): number {
  throw new Error('Not implemented')
}
