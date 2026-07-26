import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  awaitedCallNames,
  findFunction,
  hasAsyncModifier,
  loadSelectedImplementation,
} from '#source-policy'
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
    const assertion = expect(p).resolves.toBe('Ada')
    await vi.advanceTimersByTimeAsync(10)
    await assertion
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
    const assertion = expect(p).resolves.toBe('Oslo')
    await vi.advanceTimersByTimeAsync(20)
    await assertion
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
    const assertion = expect(p).resolves.toBe('Rome')
    await vi.advanceTimersByTimeAsync(10)
    await assertion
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
    const assertion = expect(p).resolves.toBe('X')
    await vi.advanceTimersByTimeAsync(40) // user not resolved yet
    expect(addressCalled).toBe(false)
    await vi.advanceTimersByTimeAsync(20) // user resolves at 50, then address starts
    await assertion
    expect(addressCalled).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not call fetchAddress when fetchUser rejects and preserves the reason', async () => {
    const reason = { code: 'USER_FAILED' }
    const fetchAddress = vi.fn()
    await expect(
      loadUserCity(() => Promise.reject(reason), fetchAddress),
    ).rejects.toBe(reason)
    expect(fetchAddress).not.toHaveBeenCalled()
  })

  it('preserves an address rejection reason by identity', async () => {
    const reason = new Error('address failed')
    await expect(
      loadUserCity(
        () => Promise.resolve({ id: 7 }),
        () => Promise.reject(reason),
      ),
    ).rejects.toBe(reason)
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

  it('adopts a rejected promise and preserves its reason', async () => {
    const reason = { code: 'INNER_REJECTION' }
    const inner = Promise.reject(reason)
    // A broken candidate may ignore the supplied promise instead of adopting it.
    void inner.catch(() => {})
    await expect(alwaysAsync(inner)).rejects.toBe(reason)
  })
})

describe('required async/await technique', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('loadUserName is async and awaits fetchUser', () => {
    const implementation = findFunction(sourceFile, 'loadUserName')
    expect(
      hasAsyncModifier(implementation),
      'loadUserName must be declared async',
    ).toBe(true)
    expect(
      awaitedCallNames(implementation),
      'loadUserName must await the fetchUser call used by its implementation',
    ).toContain('fetchUser')
  })

  it('loadUserCity is async and awaits both dependent calls', () => {
    const implementation = findFunction(sourceFile, 'loadUserCity')
    expect(
      hasAsyncModifier(implementation),
      'loadUserCity must be declared async',
    ).toBe(true)
    expect(
      awaitedCallNames(implementation),
      'loadUserCity must await fetchUser and fetchAddress',
    ).toEqual(['fetchUser', 'fetchAddress'])
  })

  it('alwaysAsync relies on the async function contract', () => {
    expect(
      hasAsyncModifier(findFunction(sourceFile, 'alwaysAsync')),
      'alwaysAsync must be declared async so it always returns an adopting promise',
    ).toBe(true)
  })
})
