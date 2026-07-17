import { describe, expectTypeOf, it } from 'vitest'
import {
  add,
  money,
  multiply,
  orderId,
  unsafeUserId,
  userId,
  type Money,
  type OrderId,
  type UserId,
} from '#ex/senior/07-branded-types'

describe('branded ids — nominal typing', () => {
  it('smart constructors return the branded type', () => {
    expectTypeOf(userId('u_abcdef12')).toEqualTypeOf<UserId>()
    expectTypeOf(orderId('o_abcdef12')).toEqualTypeOf<OrderId>()
    expectTypeOf(unsafeUserId('x')).toEqualTypeOf<UserId>()
  })

  it('a plain string is not assignable to a branded id', () => {
    // @ts-expect-error — raw strings must go through a smart constructor
    const id: UserId = 'u_abcdef12'
    void id
  })

  it('UserId and OrderId are mutually unassignable', () => {
    const u = userId('u_abcdef12')
    // @ts-expect-error — a UserId is not an OrderId
    const o: OrderId = u
    void o
  })

  it('a branded id is still usable as its underlying string', () => {
    const u = userId('u_abcdef12')
    expectTypeOf(u).toMatchTypeOf<string>()
    expectTypeOf(u.toUpperCase()).toEqualTypeOf<string>()
  })
})

describe('Money — currency in the type', () => {
  const usd = money(1050n, 'USD')
  const eur = money(500n, 'EUR')

  it('money infers the currency literal', () => {
    expectTypeOf(usd).toEqualTypeOf<Money<'USD'>>()
    expectTypeOf(eur).toEqualTypeOf<Money<'EUR'>>()
  })

  it('add preserves the currency and rejects mixed currencies', () => {
    expectTypeOf(add(usd, money(1n, 'USD'))).toEqualTypeOf<Money<'USD'>>()

    // @ts-expect-error — cannot add USD and EUR
    add(usd, eur)

    // @ts-expect-error — order does not matter; still a mismatch
    add(eur, usd)
  })

  it('multiply preserves the currency', () => {
    expectTypeOf(multiply(usd, 1.5)).toEqualTypeOf<Money<'USD'>>()
  })
})
