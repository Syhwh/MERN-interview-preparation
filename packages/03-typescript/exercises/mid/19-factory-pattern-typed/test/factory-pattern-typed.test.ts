import { describe, expect, it } from 'vitest'
import {
  createShape,
  type Shape,
  ShapeRegistry,
} from '#ex/mid/19-factory-pattern-typed'

describe('factory-pattern-typed — normal cases', () => {
  it('creates a circle with the right area and perimeter', () => {
    const circle = createShape({ kind: 'circle', radius: 2 })
    expect(circle.kind).toBe('circle')
    expect(circle.area()).toBeCloseTo(Math.PI * 4)
    expect(circle.perimeter()).toBeCloseTo(2 * Math.PI * 2)
  })

  it('creates a rect with the right area and perimeter', () => {
    const rect = createShape({ kind: 'rect', w: 3, h: 4 })
    expect(rect.kind).toBe('rect')
    expect(rect.area()).toBe(12)
    expect(rect.perimeter()).toBe(14)
  })

  it('registry.create dispatches to the registered factory', () => {
    const registry = new ShapeRegistry()
    registry.register('circle', (spec) => createShape(spec))
    registry.register('rect', (spec) => createShape(spec))

    expect(registry.create({ kind: 'rect', w: 2, h: 5 }).area()).toBe(10)
    expect(registry.create({ kind: 'circle', radius: 1 }).area()).toBeCloseTo(Math.PI)
  })

  it('register returns the registry for chaining', () => {
    const registry = new ShapeRegistry()
    const chained = registry
      .register('circle', (spec) => createShape(spec))
      .register('rect', (spec) => createShape(spec))
    expect(chained).toBe(registry)
  })
})

describe('factory-pattern-typed — edge cases', () => {
  it('registry can override a kind with a custom factory', () => {
    const registry = new ShapeRegistry()
    const unit: Shape = {
      kind: 'circle',
      area: () => 1,
      perimeter: () => 1,
    }
    registry.register('circle', () => unit)
    expect(registry.create({ kind: 'circle', radius: 99 })).toBe(unit)
  })

  it('registry.create throws for an unregistered kind', () => {
    const registry = new ShapeRegistry()
    expect(() => registry.create({ kind: 'circle', radius: 1 })).toThrowError(
      /no factory registered/i,
    )
  })

  it('a zero-radius circle has zero area and perimeter', () => {
    const circle = createShape({ kind: 'circle', radius: 0 })
    expect(circle.area()).toBe(0)
    expect(circle.perimeter()).toBe(0)
  })
})
