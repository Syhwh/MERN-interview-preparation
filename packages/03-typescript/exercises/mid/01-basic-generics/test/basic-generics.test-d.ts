import { describe, expectTypeOf, it } from 'vitest'
import { first, identity, last, Stack } from '#ex/mid/01-basic-generics'

describe('identity — type level', () => {
  it('preserves the exact input type', () => {
    expectTypeOf(identity(42)).toEqualTypeOf<number>()
    expectTypeOf(identity('x' as const)).toEqualTypeOf<'x'>()
  })
})

describe('first / last — type level', () => {
  it('infer the element type and admit undefined', () => {
    expectTypeOf(first([1, 2, 3])).toEqualTypeOf<number | undefined>()
    expectTypeOf(last(['a', 'b'])).toEqualTypeOf<string | undefined>()
  })

  it('accept readonly arrays', () => {
    const ro: readonly number[] = [1, 2]
    expectTypeOf(first(ro)).toEqualTypeOf<number | undefined>()
  })
})

describe('Stack — type level', () => {
  it('pop and peek are T | undefined, size is number', () => {
    const s = new Stack<string>()
    expectTypeOf(s.pop()).toEqualTypeOf<string | undefined>()
    expectTypeOf(s.peek()).toEqualTypeOf<string | undefined>()
    expectTypeOf(s.size()).toEqualTypeOf<number>()
  })

  it('rejects pushing a value of the wrong type', () => {
    const s = new Stack<number>()
    // @ts-expect-error — a string is not assignable to Stack<number>
    s.push('nope')
  })
})
