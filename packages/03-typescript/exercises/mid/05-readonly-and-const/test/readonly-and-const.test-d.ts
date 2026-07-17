import { describe, expectTypeOf, it } from 'vitest'
import { asReadonly, asTuple, sum } from '#ex/mid/05-readonly-and-const'

describe('sum — type level', () => {
  it('accepts a readonly number array', () => {
    const ro: readonly number[] = [1, 2, 3]
    expectTypeOf(sum(ro)).toEqualTypeOf<number>()
  })

  it('a readonly array cannot be mutated', () => {
    const ro: readonly number[] = [1, 2, 3]
    // @ts-expect-error — push does not exist on a readonly array
    ro.push(4)
  })
})

describe('asReadonly — type level', () => {
  it('returns Readonly<T> and blocks property writes', () => {
    const frozen = asReadonly({ a: 1, b: 'x' })
    expectTypeOf(frozen).toEqualTypeOf<Readonly<{ a: number; b: string }>>()
    // @ts-expect-error — a is readonly on the returned view
    frozen.a = 2
  })
})

describe('asTuple — type level', () => {
  it('preserves literal element types as a readonly tuple', () => {
    expectTypeOf(asTuple(1, 'a', true)).toEqualTypeOf<readonly [1, 'a', true]>()
  })

  it('produces a readonly tuple that cannot be pushed to', () => {
    const t = asTuple(1, 2, 3)
    // @ts-expect-error — the returned tuple is readonly
    t.push(4)
  })
})
