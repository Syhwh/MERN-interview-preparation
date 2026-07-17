/**
 * Typed factory pattern — discriminated specs and a shape registry.
 * See README.md for the full contract.
 */

/** A shape specification, discriminated by `kind`. */
export type ShapeSpec =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; w: number; h: number }

/** The behavioural contract every shape satisfies. */
export interface Shape {
  readonly kind: ShapeSpec['kind']
  area(): number
  perimeter(): number
}

/** A factory for one shape kind — its spec is narrowed by `kind`. */
export type ShapeFactory<K extends ShapeSpec['kind']> = (
  spec: Extract<ShapeSpec, { kind: K }>,
) => Shape

/** Builds the concrete `Shape` for a spec, narrowing the extra fields by `kind`. */
export function createShape(spec: ShapeSpec): Shape {
  throw new Error('Not implemented')
}

/** A registry mapping each `kind` to a factory. */
export class ShapeRegistry {
  register<K extends ShapeSpec['kind']>(kind: K, factory: ShapeFactory<K>): this {
    throw new Error('Not implemented')
  }

  create(spec: ShapeSpec): Shape {
    throw new Error('Not implemented')
  }
}
