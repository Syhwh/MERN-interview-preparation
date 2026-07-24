import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alwaysAsync, loadUserCity, loadUserName } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function resolveAfter(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

describe('loadUserName', () => {
  it('awaits the fetched user and returns its name', async () => {
    const fetchUser = () => resolveAfter(10, { id: 1, name: 'Ada' })
    const p = loadUserName(fetchUser)
    await vi.advanceTimersByTimeAsync(10)
    await expect(p).resolves.toBe('Ada')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('returns a promise, not the raw user object', async () => {
    const p = loadUserName(() => Promise.resolve({ id: 2, name: 'Lin' }))
    expect(typeof p.then).toBe('function')
    await expect(p).resolves.toBe('Lin')
  })

  it('rejects when the fetch rejects', async () => {
    const boom = new Error('network down')
    await expect(loadUserName(() => Promise.reject(boom))).rejects.toBe(boom)
  })
})

describe('loadUserCity', () => {
  it('awaits the user, then the address, and returns the city', async () => {
    const fetchUser = () => resolveAfter(10, { id: 7 })
    const fetchAddress = (id) => resolveAfter(10, { id, city: 'Oslo' })
    const p = loadUserCity(fetchUser, fetchAddress)
    await vi.advanceTimersByTimeAsync(20)
    await expect(p).resolves.toBe('Oslo')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('passes the fetched user id into fetchAddress', async () => {
    const seen = []
    const fetchUser = () => resolveAfter(5, { id: 42 })
    const fetchAddress = (id) => {
      seen.push(id)
      return resolveAfter(5, { id, city: 'Rome' })
    }
    const p = loadUserCity(fetchUser, fetchAddress)
    await vi.advanceTimersByTimeAsync(10)
    await p
    expect(seen).toEqual([42])
  })

  it('runs the two awaits in sequence — the address waits for the user', async () => {
    let addressCalled = false
    const fetchUser = () => resolveAfter(50, { id: 1 })
    const fetchAddress = (id) => {
      addressCalled = true
      return resolveAfter(10, { id, city: 'X' })
    }
    const p = loadUserCity(fetchUser, fetchAddress)
    await vi.advanceTimersByTimeAsync(40) // user not resolved yet
    expect(addressCalled).toBe(false)
    await vi.advanceTimersByTimeAsync(20) // user resolves at 50, then address starts
    await p
    expect(addressCalled).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('alwaysAsync', () => {
  it('returns a promise even when given a plain synchronous value', async () => {
    const r = alwaysAsync(42)
    expect(typeof r.then).toBe('function')
    await expect(r).resolves.toBe(42)
  })

  it('resolves to the exact value passed in (several values)', async () => {
    await expect(alwaysAsync('hi')).resolves.toBe('hi')
    await expect(alwaysAsync(null)).resolves.toBe(null)
    await expect(alwaysAsync(0)).resolves.toBe(0)
  })

  it('unwraps a promise value — await/return flattens a nested promise', async () => {
    await expect(alwaysAsync(Promise.resolve('nested'))).resolves.toBe('nested')
  })
})
