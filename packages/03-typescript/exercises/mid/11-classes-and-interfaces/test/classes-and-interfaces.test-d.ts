import { describe, expectTypeOf, it } from 'vitest'
import {
  InMemoryUserRepo,
  type Repository,
  type User,
  UserService,
} from '#ex/mid/11-classes-and-interfaces'

describe('classes-and-interfaces — type-level contract', () => {
  it('InMemoryUserRepo conforms to Repository<User>', () => {
    const repo: Repository<User> = new InMemoryUserRepo()
    expectTypeOf(repo.getById('x')).toEqualTypeOf<User | undefined>()
    expectTypeOf(repo.all()).toEqualTypeOf<User[]>()
    expectTypeOf(repo.delete('x')).toEqualTypeOf<boolean>()
    expectTypeOf(repo.save).parameter(0).toEqualTypeOf<User>()
  })

  it('a class missing a required method does not satisfy the interface', () => {
    // @ts-expect-error — missing `delete` and `all`
    class BadRepo implements Repository<User> {
      getById(_id: string): User | undefined {
        return undefined
      }
      save(_item: User): void {}
    }
    void BadRepo
  })

  it('Repository is generic over the id-bearing entity', () => {
    type Doc = { id: string; title: string }
    const _r: Repository<Doc> = {
      getById: () => undefined,
      save: () => {},
      delete: () => false,
      all: () => [],
    }
    expectTypeOf(_r.all()).toEqualTypeOf<Doc[]>()
  })

  it('UserService exposes the shared BaseService surface', () => {
    const service = new UserService(new InMemoryUserRepo())
    expectTypeOf(service.count()).toEqualTypeOf<number>()
    expectTypeOf(service.describeAll()).toEqualTypeOf<string[]>()
    expectTypeOf(service.getOrThrow('x')).toEqualTypeOf<User>()
  })

  it('describe is protected — not part of the public surface', () => {
    const service = new UserService(new InMemoryUserRepo())
    // @ts-expect-error — describe is protected
    service.describe({ id: 'x', name: 'x', email: 'x' })
  })
})
