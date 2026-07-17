import { describe, expectTypeOf, it } from 'vitest'
import {
  type Identifiable,
  merge,
  pluckById,
  Repository,
} from '#ex/mid/18-generic-constraints'

type User = { id: string; name: string }

describe('generic-constraints — type-level contract', () => {
  it('merge returns the intersection type', () => {
    const merged = merge({ a: 1 }, { b: 'x' })
    expectTypeOf(merged).toEqualTypeOf<{ a: number } & { b: string }>()
    expectTypeOf(merged.a).toEqualTypeOf<number>()
    expectTypeOf(merged.b).toEqualTypeOf<string>()
  })

  it('merge rejects non-object arguments', () => {
    // @ts-expect-error — number is not an object
    merge(1, { b: 2 })
    // @ts-expect-error — string is not an object
    merge({ a: 1 }, 'nope')
  })

  it('pluckById returns T | undefined', () => {
    const users: User[] = []
    expectTypeOf(pluckById(users, 'u1')).toEqualTypeOf<User | undefined>()
  })

  it('pluckById rejects arrays whose element lacks an id', () => {
    // @ts-expect-error — { name } does not satisfy Identifiable
    pluckById([{ name: 'x' }], 'x')
  })

  it('Repository is generic and defaults to Identifiable', () => {
    const typed = new Repository<User>()
    expectTypeOf(typed.get('x')).toEqualTypeOf<User | undefined>()
    expectTypeOf(typed.list()).toEqualTypeOf<User[]>()

    const def = new Repository()
    expectTypeOf(def.get('x')).toEqualTypeOf<Identifiable | undefined>()
  })

  it('Repository rejects a type argument without an id', () => {
    // @ts-expect-error — { name } does not satisfy Identifiable
    new Repository<{ name: string }>()
  })
})
