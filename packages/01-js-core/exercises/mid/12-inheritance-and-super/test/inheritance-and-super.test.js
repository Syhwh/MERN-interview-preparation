import { describe, expect, it } from 'vitest'
import { Circle, Rectangle, Shape } from '../src/index.js'

describe('shapes — normal cases', () => {
  it('Circle.area computes π r²', () => {
    expect(new Circle(2).area()).toBeCloseTo(Math.PI * 4, 10)
    expect(new Circle(1).area()).toBeCloseTo(Math.PI, 10)
  })

  it('Rectangle.area computes width × height', () => {
    expect(new Rectangle(3, 4).area()).toBe(12)
    expect(new Rectangle(5, 2).area()).toBe(10)
  })

  it('describe() is inherited from Shape and uses the overridden area', () => {
    expect(new Rectangle(3, 4).describe()).toBe('rectangle with area 12.00')
    expect(new Circle(2).describe()).toBe('circle with area 12.57')
  })

  it('super(...) sets this.name on subclass instances', () => {
    expect(new Circle(1).name).toBe('circle')
    expect(new Rectangle(1, 1).name).toBe('rectangle')
  })

  it('Shape.largest returns the greatest-area shape', () => {
    const c = new Circle(2) // ≈ 12.57
    const r = new Rectangle(3, 4) // 12
    expect(Shape.largest([r, c])).toBe(c)
    expect(Shape.largest([c, r])).toBe(c)
  })
})

describe('shapes — edge cases', () => {
  it('base Shape.area() throws "not implemented"', () => {
    expect(() => new Shape('x').area()).toThrow('not implemented')
  })

  it('subclass instances are instanceof both the subclass and Shape', () => {
    const c = new Circle(1)
    const r = new Rectangle(1, 1)
    expect(c).toBeInstanceOf(Circle)
    expect(c).toBeInstanceOf(Shape)
    expect(r).toBeInstanceOf(Rectangle)
    expect(r).toBeInstanceOf(Shape)
    expect(c).not.toBeInstanceOf(Rectangle)
  })

  it('describe() is defined only on Shape, not copied onto subclasses', () => {
    // Behavioral: the inherited describe still works for a subclass...
    expect(new Circle(2).describe()).toBe('circle with area 12.57')
    // ...because it is inherited, not owned by the subclass prototype.
    expect(Object.prototype.hasOwnProperty.call(Circle.prototype, 'describe')).toBe(false)
    expect(Object.prototype.hasOwnProperty.call(Shape.prototype, 'describe')).toBe(true)
  })

  it('Shape.largest([]) is undefined', () => {
    expect(Shape.largest([])).toBeUndefined()
  })

  it('Shape.largest resolves ties to the first shape', () => {
    const a = new Rectangle(2, 6) // 12
    const b = new Rectangle(3, 4) // 12
    const c = new Rectangle(4, 3) // 12
    expect(Shape.largest([a, b, c])).toBe(a)
  })

  it('largest works with a single shape', () => {
    const only = new Circle(3)
    expect(Shape.largest([only])).toBe(only)
  })
})
