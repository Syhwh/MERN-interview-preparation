import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TimeoutError, TypedEmitter } from '#ex/senior/06-typed-event-emitter'

type User = { id: string; name: string }

type Events = {
  login: [user: User, at: Date]
  logout: []
  message: [text: string]
}

const ada: User = { id: 'u1', name: 'Ada' }

describe('typed-event-emitter — normal cases', () => {
  it('invokes listeners with the emitted payload', () => {
    const emitter = new TypedEmitter<Events>()
    const seen: [User, Date][] = []
    emitter.on('login', (user, at) => seen.push([user, at]))

    const at = new Date('2026-01-01')
    expect(emitter.emit('login', ada, at)).toBe(true)
    expect(seen).toEqual([[ada, at]])
  })

  it('returns false when emitting with no listeners', () => {
    const emitter = new TypedEmitter<Events>()
    expect(emitter.emit('logout')).toBe(false)
    expect(emitter.emit('message', 'hi')).toBe(false)
  })

  it('calls listeners in registration order', () => {
    const emitter = new TypedEmitter<Events>()
    const order: number[] = []
    emitter.on('logout', () => order.push(1))
    emitter.on('logout', () => order.push(2))
    emitter.on('logout', () => order.push(3))
    emitter.emit('logout')
    expect(order).toEqual([1, 2, 3])
  })

  it('the unsubscribe thunk removes only its own registration', () => {
    const emitter = new TypedEmitter<Events>()
    const fn = vi.fn()
    const off1 = emitter.on('logout', fn)
    emitter.on('logout', fn) // same fn, second registration
    off1()
    emitter.emit('logout')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('once fires exactly once', () => {
    const emitter = new TypedEmitter<Events>()
    const fn = vi.fn()
    emitter.once('message', fn)
    emitter.emit('message', 'a')
    emitter.emit('message', 'b')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('a')
  })

  it('off removes every registration of the fn', () => {
    const emitter = new TypedEmitter<Events>()
    const fn = vi.fn()
    const other = vi.fn()
    emitter.on('logout', fn)
    emitter.on('logout', other)
    emitter.on('logout', fn)
    emitter.off('logout', fn)
    emitter.emit('logout')
    expect(fn).not.toHaveBeenCalled()
    expect(other).toHaveBeenCalledTimes(1)
  })

  it('listenerCount tracks on/once/unsubscribe per event', () => {
    const emitter = new TypedEmitter<Events>()
    expect(emitter.listenerCount('login')).toBe(0)
    const off = emitter.on('login', () => {})
    emitter.once('login', () => {})
    expect(emitter.listenerCount('login')).toBe(2)
    expect(emitter.listenerCount('logout')).toBe(0)
    off()
    expect(emitter.listenerCount('login')).toBe(1)
    emitter.emit('login', ada, new Date()) // fires the once
    expect(emitter.listenerCount('login')).toBe(0)
  })

  it('same function registered twice runs once per registration', () => {
    const emitter = new TypedEmitter<Events>()
    const fn = vi.fn()
    emitter.on('message', fn)
    emitter.on('message', fn)
    emitter.emit('message', 'x')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('waitFor resolves with the args tuple of the next emission', async () => {
    const emitter = new TypedEmitter<Events>()
    const promise = emitter.waitFor('login')
    const at = new Date('2026-02-02')
    emitter.emit('login', ada, at)
    await expect(promise).resolves.toEqual([ada, at])
  })

  it('waitFor with a filter skips non-matching emissions', async () => {
    const emitter = new TypedEmitter<Events>()
    const promise = emitter.waitFor('message', {
      filter: (text) => text.startsWith('important'),
    })
    emitter.emit('message', 'noise')
    expect(emitter.listenerCount('message')).toBe(1) // still waiting
    emitter.emit('message', 'important: hello')
    await expect(promise).resolves.toEqual(['important: hello'])
  })
})

describe('typed-event-emitter — edge cases', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('unsubscribe is idempotent — a second call must not remove another registration', () => {
    const emitter = new TypedEmitter<Events>()
    const fn = vi.fn()
    const off1 = emitter.on('logout', fn)
    emitter.on('logout', fn)
    off1()
    off1() // must be a no-op, not remove the second registration
    emitter.emit('logout')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('a listener added during an emit is not called by that emit', () => {
    const emitter = new TypedEmitter<Events>()
    const late = vi.fn()
    emitter.on('logout', () => {
      emitter.on('logout', late)
    })
    emitter.emit('logout')
    expect(late).not.toHaveBeenCalled()
    emitter.emit('logout')
    expect(late).toHaveBeenCalledTimes(1)
  })

  it('a listener removed during an emit is still called by that emit (snapshot)', () => {
    const emitter = new TypedEmitter<Events>()
    const second = vi.fn()
    const offSecond: Array<() => void> = []
    emitter.on('logout', () => offSecond[0]?.())
    offSecond.push(emitter.on('logout', second))
    emitter.emit('logout')
    expect(second).toHaveBeenCalledTimes(1)
    emitter.emit('logout')
    expect(second).toHaveBeenCalledTimes(1) // removal took effect afterwards
  })

  it('once is removed BEFORE invocation — synchronous re-emit cannot re-trigger it', () => {
    const emitter = new TypedEmitter<Events>()
    let calls = 0
    emitter.once('logout', () => {
      calls++
      emitter.emit('logout')
    })
    emitter.emit('logout')
    expect(calls).toBe(1)
  })

  it('once can be unsubscribed before it ever fires', () => {
    const emitter = new TypedEmitter<Events>()
    const fn = vi.fn()
    const off = emitter.once('message', fn)
    off()
    emitter.emit('message', 'x')
    expect(fn).not.toHaveBeenCalled()
    off() // no-op after the fact
  })

  it('emit returns true when all listeners were once, false on the next emit', () => {
    const emitter = new TypedEmitter<Events>()
    emitter.once('logout', () => {})
    expect(emitter.emit('logout')).toBe(true)
    expect(emitter.emit('logout')).toBe(false)
  })

  it('waitFor rejects with TimeoutError and cleans up its listener', async () => {
    const emitter = new TypedEmitter<Events>()
    const promise = emitter.waitFor('login', { timeoutMs: 500 })
    expect(emitter.listenerCount('login')).toBe(1)

    vi.advanceTimersByTime(499)
    expect(emitter.listenerCount('login')).toBe(1)

    vi.advanceTimersByTime(1)
    await expect(promise).rejects.toBeInstanceOf(TimeoutError)
    expect(emitter.listenerCount('login')).toBe(0)
  })

  it('waitFor resolution cancels the timer and removes the listener', async () => {
    const emitter = new TypedEmitter<Events>()
    const promise = emitter.waitFor('message', { timeoutMs: 500 })
    emitter.emit('message', 'hi')
    await expect(promise).resolves.toEqual(['hi'])
    expect(emitter.listenerCount('message')).toBe(0)

    // If the timer were leaked, this would trigger a late rejection.
    vi.advanceTimersByTime(1000)
    await expect(promise).resolves.toEqual(['hi'])
  })

  it('waitFor with filter + timeout: non-matching traffic still times out', async () => {
    const emitter = new TypedEmitter<Events>()
    const promise = emitter.waitFor('message', {
      timeoutMs: 300,
      filter: (text) => text === 'match',
    })
    emitter.emit('message', 'miss')
    emitter.emit('message', 'miss again')
    vi.advanceTimersByTime(300)
    await expect(promise).rejects.toBeInstanceOf(TimeoutError)
    expect(emitter.listenerCount('message')).toBe(0)
  })

  it('a matching emission after timeout does not resurrect the promise', async () => {
    const emitter = new TypedEmitter<Events>()
    const promise = emitter.waitFor('message', { timeoutMs: 100 })
    vi.advanceTimersByTime(100)
    await expect(promise).rejects.toBeInstanceOf(TimeoutError)
    expect(emitter.emit('message', 'too late')).toBe(false)
  })
})
