import { describe, expectTypeOf, it } from 'vitest'
import type { Circle, Rectangle, Shape } from '#ex/junior/03-interfaces-vs-aliases'
import { area } from '#ex/junior/03-interfaces-vs-aliases'

describe('the domain model', () => {
  it('models each shape with a literal `kind` discriminant', () => {
    expectTypeOf<Circle['kind']>().toEqualTypeOf<'circle'>()
    expectTypeOf<Rectangle['kind']>().toEqualTypeOf<'rectangle'>()
    expectTypeOf<Circle['radius']>().toEqualTypeOf<number>()
    expectTypeOf<Rectangle['width']>().toEqualTypeOf<number>()
    expectTypeOf<Rectangle['height']>().toEqualTypeOf<number>()
  })

  it('models Shape as the union of the two interfaces, not `any`', () => {
    expectTypeOf<Shape>().toEqualTypeOf<Circle | Rectangle>()
    expectTypeOf<Shape>().not.toBeAny()
  })
})

describe('area', () => {
  it('takes a Shape and returns a number', () => {
    expectTypeOf(area).parameters.toEqualTypeOf<[Shape]>()
    expectTypeOf(area).parameter(0).not.toBeAny()
    expectTypeOf(area).returns.toEqualTypeOf<number>()
  })
})
