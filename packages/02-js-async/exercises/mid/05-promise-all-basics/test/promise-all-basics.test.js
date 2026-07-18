import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { allKeyed, firstSuccessful, settleAll } from '../src/index.js'

describe('settleAll', () => {
  describe('correctness', () => {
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

    it('never rejects — an all-failure input still resolves', async () => {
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

  describe('edge cases', () => {
    it('resolves to two empty buckets for an empty input', async () => {
      await expect(settleAll([])).resolves.toEqual({ fulfilled: [], rejected: [] })
    })
  })

  describe('ordering (input order, not settle order)', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('keeps each bucket in input order even when promises settle out of order', async () => {
      const slowOk = new Promise((r) => setTimeout(() => r('slow-ok'), 100))
      const fastErr = new Promise((_r, reject) => setTimeout(() => reject(new Error('fast-err')), 10))
      const midOk = new Promise((r) => setTimeout(() => r('mid-ok'), 50))
      const p = settleAll([slowOk, fastErr, midOk])
      await vi.advanceTimersByTimeAsync(100)
      const result = await p
      expect(result.fulfilled).toEqual(['slow-ok', 'mid-ok'])
      expect(result.rejected.map((e) => e.message)).toEqual(['fast-err'])
    })
  })

  describe('purity', () => {
    it('does not mutate the input array', async () => {
      const input = deepFreeze([Promise.resolve(1), Promise.resolve(2)])
      await expect(settleAll(input)).resolves.toEqual({ fulfilled: [1, 2], rejected: [] })
    })
  })
})

describe('firstSuccessful', () => {
  describe('correctness', () => {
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

  describe('first-fulfillment semantics (any, not race)', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('returns the earliest-fulfilling input by time, not by position', async () => {
      const slow = new Promise((r) => setTimeout(() => r('slow'), 100))
      const fast = new Promise((r) => setTimeout(() => r('fast'), 10))
      const p = firstSuccessful([slow, fast])
      await vi.advanceTimersByTimeAsync(100)
      await expect(p).resolves.toBe('fast')
    })

    it('a rejection that settles first does NOT win — waits for the first fulfillment', async () => {
      const earlyReject = new Promise((_r, reject) => setTimeout(() => reject(new Error('early')), 10))
      const laterOk = new Promise((r) => setTimeout(() => r('ok'), 100))
      const p = firstSuccessful([earlyReject, laterOk])
      await vi.advanceTimersByTimeAsync(100)
      await expect(p).resolves.toBe('ok')
    })
  })

  describe('all-reject → AggregateError', () => {
    it('rejects with an AggregateError carrying all reasons in input order', async () => {
      const err = await firstSuccessful([
        Promise.reject(new Error('one')),
        Promise.reject(new Error('two')),
      ]).catch((e) => e)
      expect(err).toBeInstanceOf(AggregateError)
      expect(err.errors).toHaveLength(2)
      expect(err.errors.map((e) => e.message)).toEqual(['one', 'two'])
    })

    it('rejects with an AggregateError (empty .errors) on empty input', async () => {
      const err = await firstSuccessful([]).catch((e) => e)
      expect(err).toBeInstanceOf(AggregateError)
      expect(err.errors).toEqual([])
    })
  })
})

describe('allKeyed', () => {
  describe('correctness', () => {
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

  describe('edge cases', () => {
    it('resolves to {} for an empty object', async () => {
      await expect(allKeyed({})).resolves.toEqual({})
    })

    it('fails fast (like Promise.all) if any value rejects', async () => {
      const boom = new Error('boom')
      const err = await allKeyed({ a: Promise.resolve(1), b: Promise.reject(boom) }).catch((e) => e)
      expect(err).toBe(boom)
    })
  })

  describe('key alignment (keys track values regardless of settle order)', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('keeps each key bound to its own value even when values settle out of order', async () => {
      const p = allKeyed({
        slow: new Promise((r) => setTimeout(() => r('S'), 100)),
        fast: new Promise((r) => setTimeout(() => r('F'), 10)),
      })
      await vi.advanceTimersByTimeAsync(100)
      await expect(p).resolves.toEqual({ slow: 'S', fast: 'F' })
    })
  })

  describe('purity', () => {
    it('does not mutate the source object', async () => {
      const source = deepFreeze({ a: Promise.resolve(1), b: Promise.resolve(2) })
      await expect(allKeyed(source)).resolves.toEqual({ a: 1, b: 2 })
    })
  })
})
