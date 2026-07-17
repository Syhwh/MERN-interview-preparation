import { describe, expectTypeOf, it } from 'vitest'
import { groupBy, keyBy, partition, pick } from '#ex/senior/01-generic-collections'

describe('pick — type level', () => {
  it('returns Pick<T, K> for literal key tuples', () => {
    const user = { id: 1, name: 'ada', admin: true }
    expectTypeOf(pick(user, ['id', 'name'])).toEqualTypeOf<{ id: number; name: string }>()
  })

  it('rejects keys that do not exist on the object', () => {
    const user = { id: 1, name: 'ada' }
    // @ts-expect-error — 'email' is not a key of user
    pick(user, ['email'])
    // @ts-expect-error — a valid key does not smuggle an invalid one through
    pick(user, ['id', 'email'])
  })

  it('preserves optional and readonly modifiers', () => {
    const source = {} as { readonly id: number; nickname?: string }
    expectTypeOf(pick(source, ['id', 'nickname'])).toEqualTypeOf<{
      readonly id: number
      nickname?: string
    }>()
  })
})

describe('groupBy — type level', () => {
  it('keys the record by the literal union the callback returns', () => {
    const groups = groupBy([1, 2, 3], (n) => (n % 2 === 0 ? 'even' : 'odd'))
    expectTypeOf(groups).toEqualTypeOf<Partial<Record<'even' | 'odd', number[]>>>()
  })

  it('is honest under noUncheckedIndexedAccess: buckets may be undefined', () => {
    const byLength = groupBy(['a', 'bb'], (s) => s.length)
    expectTypeOf(byLength[1]).toEqualTypeOf<string[] | undefined>()

    const evenOdd = groupBy([1, 2], (n) => (n % 2 === 0 ? 'even' : 'odd'))
    // @ts-expect-error — the bucket may be undefined; narrow before use
    evenOdd.even.push(4)
    evenOdd.even?.push(4) // narrowed access is fine
  })
})

describe('keyBy — type level', () => {
  it('maps literal-union keys to single (possibly undefined) values', () => {
    const byRole = keyBy([{ role: 'admin' as const }], (u) => u.role)
    expectTypeOf(byRole).toEqualTypeOf<Partial<Record<'admin', { role: 'admin' }>>>()
    expectTypeOf(byRole.admin).toEqualTypeOf<{ role: 'admin' } | undefined>()
  })
})

describe('partition — type level', () => {
  it('narrows both sides with a type-guard predicate', () => {
    const mixed: Array<string | number> = ['a', 1]
    const [strings, rest] = partition(mixed, (x): x is string => typeof x === 'string')
    expectTypeOf(strings).toEqualTypeOf<string[]>()
    expectTypeOf(rest).toEqualTypeOf<number[]>()
  })

  it('keeps both sides as T[] with a boolean predicate', () => {
    const [big, small] = partition([1, 2, 3], (n) => n > 2)
    expectTypeOf(big).toEqualTypeOf<number[]>()
    expectTypeOf(small).toEqualTypeOf<number[]>()
  })

  it('rejects a guard that narrows to a non-subtype of the element type', () => {
    // @ts-expect-error — Date is not a subtype of string | number
    partition(['a', 1] as Array<string | number>, (x): x is Date => x instanceof Date)
  })
})
