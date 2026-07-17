import { describe, expect, it } from 'vitest'
import { asReadonly, asTuple, sum } from '#ex/mid/05-readonly-and-const'

describe('readonly and const — normal cases', () => {
  it('sum adds up the list', () => {
    expect(sum([1, 2, 3, 4])).toBe(10)
  })

  it('asReadonly returns an equal, frozen object', () => {
    const frozen = asReadonly({ a: 1, b: 2 })
    expect(frozen).toEqual({ a: 1, b: 2 })
    expect(Object.isFrozen(frozen)).toBe(true)
  })

  it('asTuple returns the arguments as an array', () => {
    expect(asTuple(1, 'a', true)).toEqual([1, 'a', true])
  })
})

describe('readonly and const — edge cases', () => {
  it('sum of an empty list is 0', () => {
    expect(sum([])).toBe(0)
  })

  it('asReadonly on a frozen object actually prevents mutation at runtime', () => {
    const frozen = asReadonly({ a: 1 })
    expect(() => {
      // @ts-expect-error — exercising the runtime freeze from a typed context
      frozen.a = 99
    }).toThrow()
  })

  it('asTuple with no arguments is an empty tuple', () => {
    expect(asTuple()).toEqual([])
  })
})
