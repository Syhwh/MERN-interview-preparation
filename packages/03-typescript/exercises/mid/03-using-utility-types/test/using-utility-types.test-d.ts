import { describe, expectTypeOf, it } from 'vitest'
import {
  publicUser,
  summary,
  updateUser,
  type PermissionsByRole,
  type Role,
  type User,
} from '#ex/mid/03-using-utility-types'

const base = {
  id: 1,
  name: 'Ada',
  email: 'ada@example.com',
  role: 'admin',
  passwordHash: 'x9f',
} satisfies User

describe('return shapes', () => {
  it('updateUser returns a full User', () => {
    expectTypeOf(updateUser(base, { name: 'x' })).toEqualTypeOf<User>()
  })

  it('publicUser drops passwordHash', () => {
    expectTypeOf(publicUser(base)).toEqualTypeOf<Omit<User, 'passwordHash'>>()
    const pub = publicUser(base)
    // @ts-expect-error — passwordHash is not part of the public shape
    pub.passwordHash
  })

  it('summary returns Pick<User, "id" | "name">', () => {
    expectTypeOf(summary(base)).toEqualTypeOf<Pick<User, 'id' | 'name'>>()
  })
})

describe('patch key safety', () => {
  it('rejects patching a key that is not on User', () => {
    // @ts-expect-error — 'nickname' is not a key of User
    updateUser(base, { nickname: 'ada' })
  })

  it('rejects a wrong-typed value for a real key', () => {
    // @ts-expect-error — role must be a Role, not an arbitrary string
    updateUser(base, { role: 'superuser' })
  })
})

describe('PermissionsByRole', () => {
  it('maps every Role to a list of permission strings', () => {
    expectTypeOf<PermissionsByRole>().toEqualTypeOf<Record<Role, string[]>>()
  })
})
