/**
 * A circle. An `interface` is the natural fit for a named object shape you might
 * later extend or implement.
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
 * The set of shapes, modelled as a `type` alias because a union is not an object
 * shape and cannot be written as an `interface`. The shared literal `kind` field
 * is the discriminant that lets `area` tell the members apart.
 */
export type Shape = Circle | Rectangle

/**
 * Compute a shape's area by discriminating on `kind`. After the `circle` check,
 * `shape` narrows to `Rectangle`, so its `width`/`height` are available.
 */
export function area(shape: Shape): number {
  if (shape.kind === 'circle') {
    return Math.PI * shape.radius ** 2
  }
  return shape.width * shape.height
}
