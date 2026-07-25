
/**
 * Abstract base shape. See README.md for the full contract.
 */
export abstract class Shape {
  readonly name: string
  constructor(name: string) {
    this.name = name

  }

  /** Abstract — subclasses must override. */
  area(): number {
    throw new Error('not implemented')
  }

  /** Human-readable description using the (overridden) area. */
  describe(): string {
    return `${this.name} with area ${this.area().toFixed(2)}`
  }

  /** The shape with the greatest area; ties resolve to the first. */
  static largest(shapes: Shape[]): Shape | undefined {
    return shapes.reduce<Shape | undefined>((largest, shape) => {
      if (largest === undefined || shape.area() > largest.area()) {
        return shape
      }
      return largest
    }, undefined)
  }
}

export class Circle extends Shape {
  radius: number
  constructor(radius: number) {
    super('circle')
    this.radius = radius
  }

  override area(): number {
    return Math.PI * this.radius ** 2
  }
}

export class Rectangle extends Shape {
  width: number
  height: number
  constructor(width: number, height: number) {
    super('rectangle')
    this.width = width
    this.height = height
  }

  override area(): number {
    return this.width * this.height
  }
}
