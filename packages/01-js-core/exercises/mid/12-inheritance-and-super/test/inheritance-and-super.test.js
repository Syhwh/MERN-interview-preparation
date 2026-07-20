import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { Circle, Rectangle, Shape } from '../src/index.js'

describe('Circle', () => {
  describe('correctness', () => {
    it('area computes π·r² across several radii', () => {
      expect(new Circle(1).area()).toBeCloseTo(Math.PI, 10)
      expect(new Circle(2).area()).toBeCloseTo(Math.PI * 4, 10)
      expect(new Circle(3).area()).toBeCloseTo(Math.PI * 9, 10)
      expect(new Circle(10).area()).toBeCloseTo(Math.PI * 100, 10)
    })

    it('super("circle") wires this.name onto the instance', () => {
      expect(new Circle(1).name).toBe('circle')
    })

    it('inherited describe() uses the overridden area()', () => {
      expect(new Circle(2).describe()).toBe('circle with area 12.57')
      expect(new Circle(1).describe()).toBe('circle with area 3.14')
    })
  })

  describe('defined behavior for edge shapes', () => {
    it('a zero radius has area 0', () => {
      expect(new Circle(0).area()).toBe(0)
      expect(new Circle(0).describe()).toBe('circle with area 0.00')
    })
  })
})

describe('Rectangle', () => {
  describe('correctness', () => {
    it('area computes width × height across several dimensions', () => {
      expect(new Rectangle(3, 4).area()).toBe(12)
      expect(new Rectangle(5, 2).area()).toBe(10)
      expect(new Rectangle(1, 1).area()).toBe(1)
      expect(new Rectangle(7, 6).area()).toBe(42)
    })

    it('super("rectangle") wires this.name onto the instance', () => {
      expect(new Rectangle(1, 1).name).toBe('rectangle')
    })

    it('inherited describe() renders the area to two decimals', () => {
      expect(new Rectangle(3, 4).describe()).toBe('rectangle with area 12.00')
      expect(new Rectangle(1, 1).describe()).toBe('rectangle with area 1.00')
    })
  })

  describe('defined behavior for edge shapes', () => {
    it('a zero side has area 0', () => {
      expect(new Rectangle(0, 5).area()).toBe(0)
      expect(new Rectangle(5, 0).area()).toBe(0)
    })
  })
})

describe('Shape — abstract base', () => {
  describe('input validation', () => {
    it('base area() throws "not implemented"', () => {
      expect(() => new Shape('x').area()).toThrow('not implemented')
    })

    it('base describe() surfaces the abstract area() throw (no silent default)', () => {
      // describe() calls this.area(); on an un-overridden Shape that must throw
      // rather than fabricate a value like 0.
      expect(() => new Shape('x').describe()).toThrow('not implemented')
    })
  })

  describe('encapsulation & prototype chain', () => {
    it('describe() lives only on Shape, not copied onto subclasses', () => {
      // The inherited describe still works for a subclass instance...
      expect(new Circle(2).describe()).toBe('circle with area 12.57')
      // ...because it is inherited, not owned by the subclass prototype.
      expect(
        Object.prototype.hasOwnProperty.call(Shape.prototype, 'describe'),
      ).toBe(true)
      expect(
        Object.prototype.hasOwnProperty.call(Circle.prototype, 'describe'),
      ).toBe(false)
      expect(
        Object.prototype.hasOwnProperty.call(Rectangle.prototype, 'describe'),
      ).toBe(false)
    })

    it('each subclass owns its own area() override', () => {
      expect(new Circle(2).area()).toBeCloseTo(Math.PI * 4, 10)
      expect(new Rectangle(3, 4).area()).toBe(12)
      expect(
        Object.prototype.hasOwnProperty.call(Circle.prototype, 'area'),
      ).toBe(true)
      expect(
        Object.prototype.hasOwnProperty.call(Rectangle.prototype, 'area'),
      ).toBe(true)
    })

    it('subclass prototypes chain to Shape.prototype', () => {
      const c = new Circle(1)
      const r = new Rectangle(1, 1)
      expect(c).toBeInstanceOf(Shape)
      expect(r).toBeInstanceOf(Shape)
      expect(Object.getPrototypeOf(Circle.prototype)).toBe(Shape.prototype)
      expect(Object.getPrototypeOf(Rectangle.prototype)).toBe(Shape.prototype)
    })

    it('instances are instanceof their own class AND Shape, but not siblings', () => {
      const c = new Circle(1)
      const r = new Rectangle(1, 1)
      expect(c).toBeInstanceOf(Circle)
      expect(c).toBeInstanceOf(Shape)
      expect(r).toBeInstanceOf(Rectangle)
      expect(r).toBeInstanceOf(Shape)
      expect(c).not.toBeInstanceOf(Rectangle)
      expect(r).not.toBeInstanceOf(Circle)
    })
  })

  describe('polymorphism (anti-"works-for-sample" trap)', () => {
    it('describe() dispatches to whichever subclass area() the instance carries', () => {
      const shapes = [new Circle(2), new Rectangle(3, 4), new Circle(1)]
      expect(shapes.map((s) => s.describe())).toEqual([
        'circle with area 12.57',
        'rectangle with area 12.00',
        'circle with area 3.14',
      ])
    })
  })
})

describe('Shape.largest', () => {
  describe('correctness', () => {
    it('returns the greatest-area shape regardless of input order', () => {
      const c = new Circle(2) // ≈ 12.57
      const r = new Rectangle(3, 4) // 12
      expect(Shape.largest([r, c])).toBe(c)
      expect(Shape.largest([c, r])).toBe(c)
    })

    it('compares by area() across mixed subclass types', () => {
      const small = new Circle(1) // ≈ 3.14
      const mid = new Rectangle(2, 5) // 10
      const big = new Circle(3) // ≈ 28.27
      expect(Shape.largest([small, mid, big])).toBe(big)
    })

    it('works with a single shape', () => {
      const only = new Circle(3)
      expect(Shape.largest([only])).toBe(only)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('an empty array yields undefined', () => {
      expect(Shape.largest([])).toBeUndefined()
    })

    it('resolves ties to the FIRST such shape (not a sort artifact)', () => {
      const a = new Rectangle(2, 6) // 12
      const b = new Rectangle(3, 4) // 12
      const c = new Rectangle(4, 3) // 12
      expect(Shape.largest([a, b, c])).toBe(a)
    })

    it('a strictly-greater later shape still wins the comparison', () => {
      const rect = new Rectangle(4, 3) // 12
      const circ = new Circle(3) // ≈ 28.27 — strictly greater, seen second
      expect(Shape.largest([rect, circ])).toBe(circ)
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate the input array (frozen array still works)', () => {
      const shapes = deepFreeze([new Circle(2), new Rectangle(3, 4)])
      expect(() => Shape.largest(shapes)).not.toThrow()
      expect(shapes).toHaveLength(2)
    })

    it('is deterministic across repeated calls', () => {
      const c = new Circle(2)
      const r = new Rectangle(3, 4)
      expectDeterministic(Shape.largest, [c, r])
      expect(Shape.largest([c, r])).toBe(Shape.largest([c, r]))
    })

    it('area() is a pure read — repeated calls agree and do not mutate the instance', () => {
      const c = new Circle(2)
      expect(c.area()).toBe(c.area())
      expect(c.radius).toBe(2)
    })
  })
})

describe('independent-instance state', () => {
  it('distinct instances hold independent dimensions', () => {
    const a = new Circle(2)
    const b = new Circle(5)
    expect(a.area()).toBeCloseTo(Math.PI * 4, 10)
    expect(b.area()).toBeCloseTo(Math.PI * 25, 10)
  })

  it('mutating one instance does not affect another', () => {
    const a = new Rectangle(2, 3)
    const b = new Rectangle(2, 3)
    a.width = 10
    expect(a.area()).toBe(30)
    expect(b.area()).toBe(6)
  })
})
