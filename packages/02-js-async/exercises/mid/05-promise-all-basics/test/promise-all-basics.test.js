import { describe, expect, it } from 'vitest'
import { allKeyed, firstSuccessful, settleAll } from '../src/index.js'

describe('settleAll — normal cases', () => {
  it('partitions fulfilled values and rejection reasons, each in input order', async () => {
    const a = new Error('a')
    const b = new Error('b')
    const result = await settleAll([
      Promise.resolve(1),
      Promise.reject(a),
      Promise.resolve(2),
      Promise.reject(b),
    ])
    expect(result).toEqual({ fulfilled: [1, 2], rejected: [a, b] })
  })

  it('never rejects — a mix of failures still resolves', async () => {
    await expect(settleAll([Promise.reject(new Error('x'))])).resolves.toEqual({
      fulfilled: [],
      rejected: [expect.any(Error)],
    })
  })

  it('accepts plain (non-promise) values as fulfilled', async () => {
    const result = await settleAll([1, Promise.resolve(2), 3])
    expect(result).toEqual({ fulfilled: [1, 2, 3], rejected: [] })
  })
})

describe('firstSuccessful — normal cases', () => {
  it('resolves with the first fulfilled value, ignoring earlier rejections', async () => {
    const result = await firstSuccessful([
      Promise.reject(new Error('down')),
      Promise.resolve('primary'),
      Promise.resolve('secondary'),
    ])
    expect(result).toBe('primary')
  })

  it('resolves even when only one input fulfills', async () => {
    await expect(
      firstSuccessful([Promise.reject(new Error('a')), Promise.reject(new Error('b')), 'ok']),
    ).resolves.toBe('ok')
  })
})

describe('allKeyed — normal cases', () => {
  it('resolves an object of promises into an object of values, preserving keys', async () => {
    const result = await allKeyed({
      user: Promise.resolve({ id: 1 }),
      posts: Promise.resolve([{ id: 10 }]),
    })
    expect(result).toEqual({ user: { id: 1 }, posts: [{ id: 10 }] })
  })

  it('accepts mixed sync values and promises', async () => {
    const result = await allKeyed({ a: 1, b: Promise.resolve(2), c: 3 })
    expect(result).toEqual({ a: 1, b: 2, c: 3 })
  })
})

describe('settleAll / firstSuccessful / allKeyed — edge cases', () => {
  it('settleAll on an empty input resolves to two empty buckets', async () => {
    await expect(settleAll([])).resolves.toEqual({ fulfilled: [], rejected: [] })
  })

  it('firstSuccessful rejects with an AggregateError when all inputs reject', async () => {
    const err = await firstSuccessful([
      Promise.reject(new Error('one')),
      Promise.reject(new Error('two')),
    ]).catch((e) => e)
    expect(err).toBeInstanceOf(AggregateError)
    expect(err.errors).toHaveLength(2)
    expect(err.errors.map((e) => e.message)).toEqual(['one', 'two'])
  })

  it('firstSuccessful rejects with an AggregateError on empty input', async () => {
    const err = await firstSuccessful([]).catch((e) => e)
    expect(err).toBeInstanceOf(AggregateError)
    expect(err.errors).toEqual([])
  })

  it('allKeyed on an empty object resolves to an empty object', async () => {
    await expect(allKeyed({})).resolves.toEqual({})
  })

  it('allKeyed rejects if any value rejects (fail-fast like Promise.all)', async () => {
    await expect(
      allKeyed({ a: Promise.resolve(1), b: Promise.reject(new Error('boom')) }),
    ).rejects.toThrow('boom')
  })
})
