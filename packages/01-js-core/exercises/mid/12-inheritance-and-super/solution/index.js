/**
 * Abstract base shape. See README.md for the full contract.
 */
export class Shape {
  /**
   * @param {string} name
   */
  constructor(name) {
    this.name = name
  }

  /**
   * Abstract — subclasses must override.
   * @returns {number}
   */
  area() {
    throw new Error('not implemented')
  }

  /**
   * Human-readable description using the (overridden) area.
   * Written once here; dynamic dispatch routes `this.area()` to the subclass.
   * @returns {string}
   */
  describe() {
    return `${this.name} with area ${this.area().toFixed(2)}`
  }

  /**
   * The shape with the greatest area; ties resolve to the first.
   * @param {Shape[]} shapes
   * @returns {Shape | undefined}
   */
  static largest(shapes) {
    let best
    let bestArea = -Infinity
    for (const shape of shapes) {
      const area = shape.area()
      // Strict `>` keeps the first shape on a tie.
      if (area > bestArea) {
        best = shape
        bestArea = area
      }
    }
    return best
  }
}

export class Circle extends Shape {
  /**
   * @param {number} radius
   */
  constructor(radius) {
    super('circle')
    this.radius = radius
  }

  /** @returns {number} */
  area() {
    return Math.PI * this.radius ** 2
  }
}

export class Rectangle extends Shape {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    super('rectangle')
    this.width = width
    this.height = height
  }

  /** @returns {number} */
  area() {
    return this.width * this.height
  }
}
