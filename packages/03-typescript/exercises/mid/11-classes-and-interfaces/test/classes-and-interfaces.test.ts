import { describe, expect, it } from 'vitest'
import {
  InMemoryUserRepo,
  type User,
  UserService,
} from '#ex/mid/11-classes-and-interfaces'

const ada: User = { id: 'u1', name: 'Ada', email: 'ada@calc.io' }
const bob: User = { id: 'u2', name: 'Bob', email: 'bob@calc.io' }

describe('classes-and-interfaces — normal cases', () => {
  it('saves and reads back by id', () => {
    const repo = new InMemoryUserRepo()
    repo.save(ada)
    expect(repo.getById('u1')).toEqual(ada)
  })

  it('returns undefined for a missing id', () => {
    const repo = new InMemoryUserRepo()
    expect(repo.getById('nope')).toBeUndefined()
  })

  it('all() returns entities in insertion order', () => {
    const repo = new InMemoryUserRepo()
    repo.save(ada)
    repo.save(bob)
    expect(repo.all()).toEqual([ada, bob])
  })

  it('delete removes and reports whether something was removed', () => {
    const repo = new InMemoryUserRepo()
    repo.save(ada)
    expect(repo.delete('u1')).toBe(true)
    expect(repo.delete('u1')).toBe(false)
    expect(repo.getById('u1')).toBeUndefined()
  })

  it('save replaces an existing entity with the same id', () => {
    const repo = new InMemoryUserRepo()
    repo.save(ada)
    const renamed: User = { ...ada, name: 'Ada Lovelace' }
    repo.save(renamed)
    expect(repo.all()).toEqual([renamed])
  })

  it('BaseService.count reflects the repository', () => {
    const repo = new InMemoryUserRepo()
    const service = new UserService(repo)
    expect(service.count()).toBe(0)
    repo.save(ada)
    repo.save(bob)
    expect(service.count()).toBe(2)
  })

  it('BaseService.describeAll uses the subclass hook', () => {
    const repo = new InMemoryUserRepo()
    repo.save(ada)
    repo.save(bob)
    const service = new UserService(repo)
    expect(service.describeAll()).toEqual(['Ada <ada@calc.io>', 'Bob <bob@calc.io>'])
  })

  it('getOrThrow returns the entity when present', () => {
    const repo = new InMemoryUserRepo()
    repo.save(ada)
    const service = new UserService(repo)
    expect(service.getOrThrow('u1')).toEqual(ada)
  })
})

describe('classes-and-interfaces — edge cases', () => {
  it('getOrThrow throws with the subclass message when missing', () => {
    const repo = new InMemoryUserRepo()
    const service = new UserService(repo)
    expect(() => service.getOrThrow('ghost')).toThrowError('No user with id "ghost"')
  })

  it('two repositories keep independent state', () => {
    const a = new InMemoryUserRepo()
    const b = new InMemoryUserRepo()
    a.save(ada)
    expect(b.all()).toEqual([])
    expect(a.all()).toEqual([ada])
  })

  it('describeAll is empty for an empty repository', () => {
    const service = new UserService(new InMemoryUserRepo())
    expect(service.describeAll()).toEqual([])
  })
})
