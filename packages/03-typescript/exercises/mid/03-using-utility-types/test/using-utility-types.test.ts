import { describe, expect, it } from 'vitest'
import { publicUser, summary, updateUser, type User } from '#ex/mid/03-using-utility-types'

const base: User = {
  id: 1,
  name: 'Ada',
  email: 'ada@example.com',
  role: 'admin',
  passwordHash: 'x9f',
}

describe('using utility types — normal cases', () => {
  it('updateUser applies the patch over the original', () => {
    const updated = updateUser(base, { name: 'Grace', role: 'editor' })
    expect(updated).toEqual({
      id: 1,
      name: 'Grace',
      email: 'ada@example.com',
      role: 'editor',
      passwordHash: 'x9f',
    })
  })

  it('publicUser strips the passwordHash', () => {
    const pub = publicUser(base)
    expect(pub).toEqual({
      id: 1,
      name: 'Ada',
      email: 'ada@example.com',
      role: 'admin',
    })
    expect('passwordHash' in pub).toBe(false)
  })

  it('summary keeps only id and name', () => {
    expect(summary(base)).toEqual({ id: 1, name: 'Ada' })
  })
})

describe('using utility types — edge cases', () => {
  it('updateUser with an empty patch returns an equal but fresh object', () => {
    const updated = updateUser(base, {})
    expect(updated).toEqual(base)
    expect(updated).not.toBe(base)
  })

  it('updateUser does not mutate the original', () => {
    updateUser(base, { name: 'Changed' })
    expect(base.name).toBe('Ada')
  })
})
