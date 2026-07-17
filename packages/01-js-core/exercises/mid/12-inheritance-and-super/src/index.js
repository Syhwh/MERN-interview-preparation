// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Abstract base shape. See README.md for the full contract.
 */
export class Shape {
  /**
   * @param {string} name
   */
  constructor(name) {
    throw new Error('Not implemented')
  }

  /**
   * Abstract — subclasses must override.
   * @returns {number}
   */
  area() {
    throw new Error('Not implemented')
  }

  /**
   * Human-readable description using the (overridden) area.
   * @returns {string}
   */
  describe() {
    throw new Error('Not implemented')
  }

  /**
   * The shape with the greatest area; ties resolve to the first.
   * @param {Shape[]} shapes
   * @returns {Shape | undefined}
   */
  static largest(shapes) {
    throw new Error('Not implemented')
  }
}

export class Circle extends Shape {
  /**
   * @param {number} radius
   */
  constructor(radius) {
    super('circle')
    throw new Error('Not implemented')
  }

  /** @returns {number} */
  area() {
    throw new Error('Not implemented')
  }
}

export class Rectangle extends Shape {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height) {
    super('rectangle')
    throw new Error('Not implemented')
  }

  /** @returns {number} */
  area() {
    throw new Error('Not implemented')
  }
}
