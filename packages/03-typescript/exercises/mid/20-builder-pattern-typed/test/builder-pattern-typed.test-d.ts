import { describe, expectTypeOf, it } from 'vitest'
import { type Query, QueryBuilder } from '#ex/mid/20-builder-pattern-typed'

describe('builder-pattern-typed — type-level contract', () => {
  it('chaining preserves the builder type', () => {
    const qb = new QueryBuilder()
    expectTypeOf(qb.select('id')).toEqualTypeOf<QueryBuilder>()
    expectTypeOf(qb.where('a', '=', 1)).toEqualTypeOf<QueryBuilder>()
    expectTypeOf(qb.orderBy('a')).toEqualTypeOf<QueryBuilder>()
    expectTypeOf(qb.limit(1)).toEqualTypeOf<QueryBuilder>()
  })

  it('build returns the Query shape', () => {
    const query = new QueryBuilder().select('id').build()
    expectTypeOf(query).toEqualTypeOf<Query>()
    expectTypeOf(query.fields).toEqualTypeOf<string[]>()
    expectTypeOf(query.limit).toEqualTypeOf<number | undefined>()
  })

  it('where rejects an invalid operator', () => {
    const qb = new QueryBuilder()
    // @ts-expect-error — '===' is not a valid operator
    qb.where('a', '===', 1)
  })

  it('orderBy rejects an invalid direction', () => {
    const qb = new QueryBuilder()
    // @ts-expect-error — 'sideways' is not a valid direction
    qb.orderBy('a', 'sideways')
  })
})
