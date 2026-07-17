import { describe, expectTypeOf, it } from 'vitest'
import { Entity, FullEntity, TimestampedEntity } from '#ex/mid/17-mixins'

describe('mixins — type-level contract', () => {
  it('a Timestamped instance has base + timestamp members', () => {
    const e = new TimestampedEntity('x')
    expectTypeOf(e.id).toEqualTypeOf<string>()
    expectTypeOf(e.createdAt).toEqualTypeOf<Date>()
    expectTypeOf(e.age()).toEqualTypeOf<number>()
    // A Timestamped instance is assignable to its base type.
    const asBase: Entity = e
    expectTypeOf(asBase.id).toEqualTypeOf<string>()
  })

  it('the fully composed instance has every member', () => {
    const e = new FullEntity('x')
    expectTypeOf(e.id).toEqualTypeOf<string>()
    expectTypeOf(e.createdAt).toEqualTypeOf<Date>()
    expectTypeOf(e.age()).toEqualTypeOf<number>()
    expectTypeOf(e.toJSON()).toEqualTypeOf<string>()
  })

  it('the base class does not gain mixin members', () => {
    const e = new Entity('x')
    expectTypeOf(e.id).toEqualTypeOf<string>()
    // @ts-expect-error — createdAt only exists on the Timestamped mixin
    e.createdAt
  })
})
