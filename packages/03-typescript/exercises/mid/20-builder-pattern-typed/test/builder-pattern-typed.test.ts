import { describe, expect, it } from 'vitest'
import { QueryBuilder } from '#ex/mid/20-builder-pattern-typed'

describe('builder-pattern-typed — normal cases', () => {
  it('builds the accumulated query object', () => {
    const query = new QueryBuilder()
      .select('id', 'name')
      .where('age', '>', 18)
      .orderBy('name', 'desc')
      .limit(10)
      .build()

    expect(query).toEqual({
      fields: ['id', 'name'],
      filters: [{ field: 'age', op: '>', value: 18 }],
      orderBy: { field: 'name', direction: 'desc' },
      limit: 10,
    })
  })

  it('each chainable method returns the same builder', () => {
    const qb = new QueryBuilder()
    expect(qb.select('id')).toBe(qb)
    expect(qb.where('a', '=', 1)).toBe(qb)
    expect(qb.orderBy('a')).toBe(qb)
    expect(qb.limit(1)).toBe(qb)
  })

  it('orderBy direction defaults to asc', () => {
    const query = new QueryBuilder().orderBy('name').build()
    expect(query.orderBy).toEqual({ field: 'name', direction: 'asc' })
  })

  it('select accumulates across multiple calls', () => {
    const query = new QueryBuilder().select('a').select('b', 'c').build()
    expect(query.fields).toEqual(['a', 'b', 'c'])
  })

  it('multiple where clauses accumulate', () => {
    const query = new QueryBuilder()
      .where('a', '=', 1)
      .where('b', '!=', 2)
      .build()
    expect(query.filters).toEqual([
      { field: 'a', op: '=', value: 1 },
      { field: 'b', op: '!=', value: 2 },
    ])
  })
})

describe('builder-pattern-typed — edge cases', () => {
  it('omits orderBy and limit when never set', () => {
    const query = new QueryBuilder().select('id').build()
    expect(query).toEqual({ fields: ['id'], filters: [] })
    expect('orderBy' in query).toBe(false)
    expect('limit' in query).toBe(false)
  })

  it('build returns a snapshot — later mutation does not leak in', () => {
    const qb = new QueryBuilder().select('id').limit(10)
    const first = qb.build()
    qb.select('name').limit(20)
    const second = qb.build()

    expect(first.fields).toEqual(['id'])
    expect(first.limit).toBe(10)
    expect(second.fields).toEqual(['id', 'name'])
    expect(second.limit).toBe(20)
  })

  it('mutating a built query does not affect the builder or future builds', () => {
    const qb = new QueryBuilder().select('id')
    const query = qb.build()
    query.fields.push('hacked')
    expect(qb.build().fields).toEqual(['id'])
  })

  it('an empty builder builds an empty query', () => {
    expect(new QueryBuilder().build()).toEqual({ fields: [], filters: [] })
  })
})
