import { describe, expect, it } from 'vitest'
import { isError, isSuccess, load, loading } from '../src/index.js'

describe('loading', () => {
  it('returns the loading state', () => {
    expect(loading()).toEqual({ status: 'loading' })
  })
})

describe('load', () => {
  it('wraps a resolved value in a success state', async () => {
    const result = await load(() => Promise.resolve({ id: 1 }))
    expect(result).toEqual({ status: 'success', data: { id: 1 } })
  })

  it('wraps a rejection in an error state with the ORIGINAL reason', async () => {
    const boom = new Error('network down')
    const result = await load(() => Promise.reject(boom))
    expect(result).toEqual({ status: 'error', error: boom })
    // the same error object, not a copy or a message string
    expect(result.status === 'error' && result.error).toBe(boom)
  })

  it('never throws — a rejecting fetcher still resolves to a state', async () => {
    await expect(load(() => Promise.reject('x'))).resolves.toEqual({
      status: 'error',
      error: 'x',
    })
  })

  it('treats a synchronously-thrown fetcher as an error state too', async () => {
    const result = await load(() => {
      throw new Error('sync')
    })
    expect(result.status).toBe('error')
  })
})

describe('isSuccess / isError', () => {
  it('isSuccess is true only for the success state', () => {
    expect(isSuccess({ status: 'success', data: 1 })).toBe(true)
    expect(isSuccess({ status: 'error', error: 'e' })).toBe(false)
    expect(isSuccess({ status: 'loading' })).toBe(false)
  })

  it('isError is true only for the error state', () => {
    expect(isError({ status: 'error', error: 'e' })).toBe(true)
    expect(isError({ status: 'success', data: 1 })).toBe(false)
    expect(isError({ status: 'loading' })).toBe(false)
  })
})
