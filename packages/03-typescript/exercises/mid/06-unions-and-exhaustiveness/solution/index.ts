/**
 * A discriminated union of shapes, tagged by `kind`.
 */
export type Shape =
  | { kind: 'circle'; r: number }
  | { kind: 'square'; side: number }
  | { kind: 'triangle'; base: number; height: number }

/**
 * Exhaustiveness guard: only callable where every union member has been handled, so
 * the scrutinee has narrowed to `never`. Throws if an unexpected shape slips through.
 */
function assertNever(x: never): never {
  throw new Error(`Unhandled shape: ${JSON.stringify(x)}`)
}

/**
 * Compute the area of a shape. Each `case` narrows `s` to one variant, so the shape's
 * own fields (`r`, `side`, `base`/`height`) are available without a cast. The
 * `default: assertNever(s)` makes the switch exhaustive: add a fourth `Shape` variant
 * and this line stops compiling until the new case is handled.
 */
export function area(s: Shape): number {
  switch (s.kind) {
    case 'circle':
      return Math.PI * s.r ** 2
    case 'square':
      return s.side ** 2
    case 'triangle':
      return (s.base * s.height) / 2
    default:
      return assertNever(s)
  }
}
