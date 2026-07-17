import { describe, expect, it } from 'vitest'
import { groupBy, keyBy, partition, pick } from '#ex/senior/01-generic-collections'

describe('generic collections — normal cases', () => {
  it('pick copies exactly the requested keys', () => {
    const user = { id: 7, name: 'ada', admin: true }
    expect(pick(user, ['id', 'name'])).toEqual({ id: 7, name: 'ada' })
  })

  it('pick copies symbol keys', () => {
    const secret = Symbol('secret')
    const obj = { [secret]: 'hidden', visible: 1 }
    const picked = pick(obj, [secret])
    expect(picked[secret]).toBe('hidden')
    expect(Object.keys(picked)).toEqual([])
  })

  it('groupBy buckets items by the computed key, preserving order', () => {
    const groups = groupBy([1, 2, 3, 4, 5], (n) => (n % 2 === 0 ? 'even' : 'odd'))
    expect(groups.odd).toEqual([1, 3, 5])
    expect(groups.even).toEqual([2, 4])
  })

  it('groupBy passes the index to the callback', () => {
    const groups = groupBy(['a', 'b', 'c', 'd'], (_item, index) =>
      index < 2 ? 'head' : 'tail',
    )
    expect(groups.head).toEqual(['a', 'b'])
    expect(groups.tail).toEqual(['c', 'd'])
  })

  it('keyBy maps keys to single items', () => {
    const users = [
      { id: 'a', v: 1 },
      { id: 'b', v: 2 },
    ]
    const byId = keyBy(users, (u) => u.id)
    expect(byId.a).toEqual({ id: 'a', v: 1 })
    expect(byId.b).toEqual({ id: 'b', v: 2 })
  })

  it('keyBy passes the index to the callback', () => {
    const byIndex = keyBy(['x', 'y'], (_item, index) => index)
    expect(byIndex[0]).toBe('x')
    expect(byIndex[1]).toBe('y')
  })

  it('partition splits by a type-guard predicate, preserving order', () => {
    const mixed: Array<string | number> = ['a', 1, 'b', 2]
    const [strings, numbers] = partition(mixed, (x): x is string => typeof x === 'string')
    expect(strings).toEqual(['a', 'b'])
    expect(numbers).toEqual([1, 2])
  })

  it('partition splits by a boolean predicate', () => {
    const [big, small] = partition([5, 1, 9, 3], (n) => n > 4)
    expect(big).toEqual([5, 9])
    expect(small).toEqual([1, 3])
  })
})

describe('generic collections — edge cases', () => {
  it('all helpers handle empty input arrays', () => {
    expect(pick({ a: 1 }, [])).toEqual({})
    expect(groupBy([], () => 'k')).toEqual({})
    expect(keyBy([], () => 'k')).toEqual({})
    expect(partition([], () => true)).toEqual([[], []])
  })

  it('pick omits keys whose property is absent instead of writing undefined', () => {
    const source: { a: number; b?: string } = { a: 1 }
    const picked = pick(source, ['a', 'b'])
    expect(picked).toEqual({ a: 1 })
    expect(Object.hasOwn(picked, 'b')).toBe(false)
  })

  it('pick keeps a property that is present but explicitly undefined', () => {
    const source: { a: number; b: string | undefined } = { a: 1, b: undefined }
    const picked = pick(source, ['b'])
    expect(Object.hasOwn(picked, 'b')).toBe(true)
    expect(picked.b).toBeUndefined()
  })

  it('pick is idempotent for duplicate keys and never mutates its input', () => {
    const source = { a: 1, b: 2 }
    const picked = pick(source, ['a', 'a', 'a'])
    expect(picked).toEqual({ a: 1 })
    expect(source).toEqual({ a: 1, b: 2 })
    expect(picked).not.toBe(source)
  })

  it('groupBy lands a "__proto__" key as an own property (no prototype pollution)', () => {
    const groups = groupBy(['x', 'y'], () => '__proto__')
    expect(Object.hasOwn(groups, '__proto__')).toBe(true)
    expect(groups['__proto__']).toEqual(['x', 'y'])
    // The global Object prototype must be untouched.
    expect(Object.hasOwn(Object.prototype, 'x')).toBe(false)
  })

  it('keyBy resolves duplicate keys with last-wins', () => {
    const users = [
      { id: 'a', v: 1 },
      { id: 'b', v: 2 },
      { id: 'a', v: 3 },
    ]
    const byId = keyBy(users, (u) => u.id)
    expect(byId.a).toEqual({ id: 'a', v: 3 })
    expect(byId.b).toEqual({ id: 'b', v: 2 })
  })

  it('partition handles predicates that match everything or nothing', () => {
    const items = [1, 2, 3]
    expect(partition(items, () => true)).toEqual([[1, 2, 3], []])
    expect(partition(items, () => false)).toEqual([[], [1, 2, 3]])
    // Fresh arrays either way — never the input itself.
    const [all] = partition(items, () => true)
    expect(all).not.toBe(items)
  })
})
