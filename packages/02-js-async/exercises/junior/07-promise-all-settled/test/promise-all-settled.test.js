import { describe, expect, it } from 'vitest'
import {
  directlyReturnsStaticCall,
  findFunction,
  loadSelectedImplementation,
  staticCallResultFeedsProcessing,
} from '#source-policy'
import { allOrNothing, collectResults } from '../src/index.js'

const resolved = (v) => Promise.resolve(v)
const rejected = (r) => {
  const promise = Promise.reject(r)
  // Broken candidates may throw before subscribing to an input rejection.
  void promise.catch(() => {})
  return promise
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  // Deferred inputs stay observed even when an unsolved candidate ignores them.
  void promise.catch(() => {})
  return { promise, resolve, reject }
}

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

  it('fails fast with the earliest rejection while other inputs are pending', async () => {
    const first = deferred()
    const second = deferred()
    const third = deferred()
    const earliestReason = new Error('earliest')
    const laterReason = new Error('later')
    const result = allOrNothing([first.promise, second.promise, third.promise])
    const assertion = expect(result).rejects.toBe(earliestReason)

    second.reject(earliestReason)
    await assertion

    first.reject(laterReason)
    third.resolve('done')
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

  it('waits for every input before resolving', async () => {
    const first = deferred()
    const second = deferred()
    const third = deferred()
    let settled = false
    const result = collectResults([
      first.promise,
      second.promise,
      third.promise,
    ]).then((value) => {
      settled = true
      return value
    })

    first.resolve('a')
    second.reject('b')
    await Promise.resolve()
    expect(settled).toBe(false)

    third.resolve('c')
    await expect(result).resolves.toEqual({
      fulfilled: ['a', 'c'],
      rejected: ['b'],
    })
  })

  it('preserves partition input order despite reverse completion order', async () => {
    const first = deferred()
    const second = deferred()
    const third = deferred()
    const fourth = deferred()
    const result = collectResults([
      first.promise,
      second.promise,
      third.promise,
      fourth.promise,
    ])

    fourth.reject('second-error')
    third.resolve('second-value')
    second.reject('first-error')
    first.resolve('first-value')

    await expect(result).resolves.toEqual({
      fulfilled: ['first-value', 'second-value'],
      rejected: ['first-error', 'second-error'],
    })
  })

  it('resolves an empty input to two empty arrays', async () => {
    await expect(collectResults([])).resolves.toEqual({ fulfilled: [], rejected: [] })
  })
})

describe('required promise-combinator technique', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('allOrNothing directly returns Promise.all(promises)', () => {
    expect(
      directlyReturnsStaticCall(
        findFunction(sourceFile, 'allOrNothing'),
        'Promise',
        'all',
        'promises',
      ),
      'allOrNothing must directly return Promise.all(promises)',
    ).toBe(true)
  })

  it('collectResults partitions the Promise.allSettled(promises) result', () => {
    const implementation = findFunction(sourceFile, 'collectResults')
    expect(
      staticCallResultFeedsProcessing(
        implementation,
        'Promise',
        'allSettled',
        'promises',
      ),
      'collectResults must iterate the awaited Promise.allSettled(promises) result',
    ).toBe(true)
  })
})
