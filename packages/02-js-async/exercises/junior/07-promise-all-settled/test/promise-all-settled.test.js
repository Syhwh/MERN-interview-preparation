import { describe, expect, it } from 'vitest'
import { allOrNothing, collectResults } from '../src/index.js'

const resolved = (v) => Promise.resolve(v)
const rejected = (r) => Promise.reject(r)

describe('allOrNothing', () => {
  it('resolves with every value in input order', async () => {
    await expect(allOrNothing([resolved(1), resolved(2), resolved(3)])).resolves.toEqual([
      1, 2, 3,
    ])
  })

  it('keeps input order even when later promises settle first', async () => {
    const slow = new Promise((r) => setTimeout(() => r('slow'), 10))
    const fast = resolved('fast')
    await expect(allOrNothing([slow, fast])).resolves.toEqual(['slow', 'fast'])
  })

  it('accepts plain (non-promise) values too', async () => {
    await expect(allOrNothing([1, resolved(2), 3])).resolves.toEqual([1, 2, 3])
  })

  it('rejects with the first rejection reason as soon as any input rejects', async () => {
    const err = new Error('boom')
    await expect(allOrNothing([resolved(1), rejected(err), resolved(3)])).rejects.toBe(err)
  })

  it('resolves an empty input to []', async () => {
    await expect(allOrNothing([])).resolves.toEqual([])
  })
})

describe('collectResults', () => {
  it('partitions fulfilled values and rejected reasons', async () => {
    const err = new Error('nope')
    const out = await collectResults([resolved('a'), rejected(err), resolved('b')])
    expect(out).toEqual({ fulfilled: ['a', 'b'], rejected: [err] })
  })

  it('never rejects — even when every input rejects', async () => {
    const e1 = new Error('1')
    const e2 = new Error('2')
    const out = await collectResults([rejected(e1), rejected(e2)])
    expect(out).toEqual({ fulfilled: [], rejected: [e1, e2] })
  })

  it('keeps each side in input order', async () => {
    const out = await collectResults([resolved(1), rejected('x'), resolved(2), rejected('y')])
    expect(out.fulfilled).toEqual([1, 2])
    expect(out.rejected).toEqual(['x', 'y'])
  })

  it('resolves an empty input to two empty arrays', async () => {
    await expect(collectResults([])).resolves.toEqual({ fulfilled: [], rejected: [] })
  })
})
