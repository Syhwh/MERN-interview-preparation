// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Abstract base shape. See README.md for the full contract.
 */
export class Shape {
  constructor(name: string) {
    void name
    throw new Error('Not implemented')
  }

  /** Abstract — subclasses must override. */
  area(): number {
    throw new Error('Not implemented')
  }

  /** Human-readable description using the (overridden) area. */
  describe(): string {
    throw new Error('Not implemented')
  }

  /** The shape with the greatest area; ties resolve to the first. */
  static largest(shapes: Shape[]): Shape | undefined {
    void shapes
    throw new Error('Not implemented')
  }
}

export class Circle extends Shape {
  constructor(radius: number) {
    super('circle')
    void radius
    throw new Error('Not implemented')
  }

  override area(): number {
    throw new Error('Not implemented')
  }
}

export class Rectangle extends Shape {
  constructor(width: number, height: number) {
    super('rectangle')
    void width
    void height
    throw new Error('Not implemented')
  }

  override area(): number {
    throw new Error('Not implemented')
  }
}
