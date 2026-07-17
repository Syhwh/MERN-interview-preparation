import { describe, expect, it } from 'vitest'
import { merge, pluckById, Repository } from '#ex/mid/18-generic-constraints'

type User = { id: string; name: string }

const ada: User = { id: 'u1', name: 'Ada' }
const bob: User = { id: 'u2', name: 'Bob' }

describe('generic-constraints — normal cases', () => {
  it('merge combines the two objects', () => {
    expect(merge({ a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 })
  })

  it('merge lets the second object win on key conflicts', () => {
    expect(merge({ x: 1, y: 1 }, { y: 2 })).toEqual({ x: 1, y: 2 })
  })

  it('merge does not mutate either input', () => {
    const a = { a: 1 }
    const b = { b: 2 }
    merge(a, b)
    expect(a).toEqual({ a: 1 })
    expect(b).toEqual({ b: 2 })
  })

  it('pluckById finds a matching item', () => {
    expect(pluckById([ada, bob], 'u2')).toBe(bob)
  })

  it('pluckById returns undefined when nothing matches', () => {
    expect(pluckById([ada, bob], 'nope')).toBeUndefined()
  })

  it('Repository stores and retrieves by id', () => {
    const repo = new Repository<User>()
    repo.add(ada)
    expect(repo.get('u1')).toBe(ada)
    expect(repo.list()).toEqual([ada])
  })
})

describe('generic-constraints — edge cases', () => {
  it('pluckById on an empty array is undefined', () => {
    expect(pluckById<User>([], 'u1')).toBeUndefined()
  })

  it('Repository.remove reports whether it removed something', () => {
    const repo = new Repository<User>()
    repo.add(ada)
    expect(repo.remove('u1')).toBe(true)
    expect(repo.remove('u1')).toBe(false)
  })

  it('Repository.add replaces an entity with the same id', () => {
    const repo = new Repository<User>()
    repo.add(ada)
    repo.add({ id: 'u1', name: 'Ada L.' })
    expect(repo.list()).toEqual([{ id: 'u1', name: 'Ada L.' }])
  })

  it('Repository works with the default type parameter', () => {
    const repo = new Repository()
    repo.add({ id: 'x' })
    expect(repo.get('x')).toEqual({ id: 'x' })
  })
})
