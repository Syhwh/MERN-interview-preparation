import { describe, expectTypeOf, it } from 'vitest'
import {
  createShape,
  type Shape,
  ShapeRegistry,
} from '#ex/mid/19-factory-pattern-typed'

describe('factory-pattern-typed — type-level contract', () => {
  it('createShape returns a Shape', () => {
    expectTypeOf(createShape({ kind: 'circle', radius: 1 })).toEqualTypeOf<Shape>()
    expectTypeOf(createShape({ kind: 'rect', w: 1, h: 2 })).toEqualTypeOf<Shape>()
  })

  it('rejects fields that do not belong to the kind', () => {
    // @ts-expect-error — a circle spec has no w/h
    createShape({ kind: 'circle', w: 3, h: 4 })

    // @ts-expect-error — a rect spec has no radius
    createShape({ kind: 'rect', radius: 1 })

    // @ts-expect-error — circle needs a radius
    createShape({ kind: 'circle' })
  })

  it('register narrows the factory spec by kind', () => {
    const registry = new ShapeRegistry()
    registry.register('circle', (spec) => {
      expectTypeOf(spec).toEqualTypeOf<{ kind: 'circle'; radius: number }>()
      return createShape(spec)
    })
    registry.register('rect', (spec) => {
      expectTypeOf(spec).toEqualTypeOf<{ kind: 'rect'; w: number; h: number }>()
      return createShape(spec)
    })
  })

  it('register is chainable and create returns a Shape', () => {
    const registry = new ShapeRegistry()
    expectTypeOf(
      registry.register('circle', (spec) => createShape(spec)),
    ).toEqualTypeOf<ShapeRegistry>()
    expectTypeOf(registry.create({ kind: 'rect', w: 1, h: 1 })).toEqualTypeOf<Shape>()
  })
})
