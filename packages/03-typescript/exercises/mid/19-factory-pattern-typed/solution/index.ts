/**
 * Typed factory pattern — discriminated specs and a shape registry.
 * See README.md for the full contract.
 */

export type ShapeSpec =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; w: number; h: number }

export interface Shape {
  readonly kind: ShapeSpec['kind']
  area(): number
  perimeter(): number
}

export type ShapeFactory<K extends ShapeSpec['kind']> = (
  spec: Extract<ShapeSpec, { kind: K }>,
) => Shape

class Circle implements Shape {
  readonly kind = 'circle'
  constructor(private readonly radius: number) {}
  area(): number {
    return Math.PI * this.radius ** 2
  }
  perimeter(): number {
    return 2 * Math.PI * this.radius
  }
}

class Rect implements Shape {
  readonly kind = 'rect'
  constructor(
    private readonly w: number,
    private readonly h: number,
  ) {}
  area(): number {
    return this.w * this.h
  }
  perimeter(): number {
    return 2 * (this.w + this.h)
  }
}

export function createShape(spec: ShapeSpec): Shape {
  // Exhaustive switch on the discriminant; each branch sees the narrowed spec.
  switch (spec.kind) {
    case 'circle':
      return new Circle(spec.radius)
    case 'rect':
      return new Rect(spec.w, spec.h)
  }
}

export class ShapeRegistry {
  // The map erases the per-kind narrowing; `register` restores it at its typed
  // boundary via a single documented cast.
  readonly #factories = new Map<ShapeSpec['kind'], (spec: ShapeSpec) => Shape>()

  register<K extends ShapeSpec['kind']>(kind: K, factory: ShapeFactory<K>): this {
    this.#factories.set(kind, factory as (spec: ShapeSpec) => Shape)
    return this
  }

  create(spec: ShapeSpec): Shape {
    const factory = this.#factories.get(spec.kind)
    if (factory === undefined) {
      throw new Error(`No factory registered for kind "${spec.kind}"`)
    }
    return factory(spec)
  }
}
