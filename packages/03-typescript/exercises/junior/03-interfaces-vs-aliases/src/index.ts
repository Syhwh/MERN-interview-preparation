// A tiny geometry domain. The two object shapes are modelled for you with
// `interface`; you model the *set* of shapes with a `type` alias and then write
// `area`. The `Shape` placeholder below is `unknown` only so the file compiles —
// replace it with the real union.

/**
 * A circle. An `interface` is the natural fit for a named object shape.
 */
export interface Circle {
  kind: 'circle'
  radius: number
}

/**
 * A rectangle — the second object shape in the domain.
 */
export interface Rectangle {
  kind: 'rectangle'
  width: number
  height: number
}

/**
 * The set of all shapes.
 *
 * TODO: model this as a `type` alias for the union of `Circle` and `Rectangle`.
 * A union is not an object shape, so it cannot be an `interface`. The shared
 * literal `kind` field is what `area` will discriminate on. Replace `unknown`.
 */
export type Shape = unknown

/**
 * Compute a shape's area: `π·r²` for a circle, `width·height` for a rectangle.
 *
 * TODO: discriminate on `shape.kind` and return the right formula. Once you have
 * modelled `Shape`, checking `shape.kind === 'circle'` narrows `shape` so its
 * fields become available.
 */
export function area(shape: Shape): number {
  throw new Error('Not implemented')
}
