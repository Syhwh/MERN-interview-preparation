import { describe, expectTypeOf, it } from 'vitest'
import { getProp, hasKey, pluck } from '#ex/mid/10-keyof-and-lookup'

const user = { id: 1, name: 'Ada', admin: true }

describe('getProp — type level', () => {
  it('returns the looked-up value type for each key', () => {
    expectTypeOf(getProp(user, 'id')).toEqualTypeOf<number>()
    expectTypeOf(getProp(user, 'name')).toEqualTypeOf<string>()
    expectTypeOf(getProp(user, 'admin')).toEqualTypeOf<boolean>()
  })

  it('rejects a key that is not on the object', () => {
    // @ts-expect-error — 'email' is not a key of user
    getProp(user, 'email')
  })
})

describe('pluck — type level', () => {
  it('returns an array of the looked-up value type', () => {
    const users = [user]
    expectTypeOf(pluck(users, 'id')).toEqualTypeOf<number[]>()
    expectTypeOf(pluck(users, 'name')).toEqualTypeOf<string[]>()
  })

  it('rejects a key not present on the element type', () => {
    // @ts-expect-error — 'missing' is not a key of the element
    pluck([user], 'missing')
  })
})

describe('hasKey — type level', () => {
  it('narrows an unknown PropertyKey to keyof T', () => {
    const key: PropertyKey = 'id'
    if (hasKey(user, key)) {
      expectTypeOf(key).toEqualTypeOf<'id' | 'name' | 'admin'>()
      // Narrowed key can now index the object safely.
      expectTypeOf(getProp(user, key)).toEqualTypeOf<number | string | boolean>()
    }
  })
})
