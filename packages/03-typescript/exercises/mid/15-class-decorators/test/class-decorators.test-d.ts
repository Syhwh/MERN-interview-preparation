import { describe, expectTypeOf, it } from 'vitest'
import {
  ApiClient,
  type Ctor,
  Point,
  registry,
} from '#ex/mid/15-class-decorators'

describe('class-decorators — type-level contract', () => {
  it('@sealed preserves the class type', () => {
    expectTypeOf(new Point(1, 2)).toEqualTypeOf<Point>()
    expectTypeOf(new Point(1, 2).distanceTo).toEqualTypeOf<(other: Point) => number>()
  })

  it('@withVersion leaves the declared static version typed', () => {
    expectTypeOf(ApiClient.version).toEqualTypeOf<string>()
    expectTypeOf(new ApiClient().request('/x')).toEqualTypeOf<string>()
  })

  it('the registry is a typed Map of constructors', () => {
    expectTypeOf(registry).toEqualTypeOf<Map<string, Ctor>>()
  })
})
