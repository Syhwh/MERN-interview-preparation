import { describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { EventEmitter } from '../src/index.js'

describe('EventEmitter — correctness', () => {
  it('calls a registered listener with the emitted args and returns true', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    bus.on('msg', fn)
    expect(bus.emit('msg', 'hello', 42)).toBe(true)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('hello', 42)
  })

  it('invokes multiple listeners in registration order', () => {
    const bus = new EventEmitter()
    const order = []
    bus.on('e', () => order.push('first'))
    bus.on('e', () => order.push('second'))
    bus.on('e', () => order.push('third'))
    bus.emit('e')
    expect(order).toEqual(['first', 'second', 'third'])
  })

  it('interleaves on() and once() in a single registration order', () => {
    const bus = new EventEmitter()
    const order = []
    bus.on('e', () => order.push('on1'))
    bus.once('e', () => order.push('once'))
    bus.on('e', () => order.push('on2'))
    bus.emit('e')
    expect(order).toEqual(['on1', 'once', 'on2'])
  })

  it('emit returns false when there are no listeners', () => {
    const bus = new EventEmitter()
    expect(bus.emit('nobody')).toBe(false)
  })

  it('tracks listenerCount as listeners are added and removed', () => {
    const bus = new EventEmitter()
    const a = () => {}
    const b = () => {}
    expect(bus.listenerCount('e')).toBe(0)
    bus.on('e', a)
    bus.on('e', b)
    expect(bus.listenerCount('e')).toBe(2)
    bus.off('e', a)
    expect(bus.listenerCount('e')).toBe(1)
  })

  it('on() returns a working unsubscribe function', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    const off = bus.on('e', fn)
    bus.emit('e')
    off()
    bus.emit('e')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(bus.listenerCount('e')).toBe(0)
  })

  it('sets `this` to the emitter inside a listener', () => {
    const bus = new EventEmitter()
    let seenThis
    bus.on('e', function () {
      seenThis = this
    })
    bus.emit('e')
    expect(seenThis).toBe(bus)
  })

  it('keeps two emitter instances independent', () => {
    const a = new EventEmitter()
    const b = new EventEmitter()
    const fn = vi.fn()
    a.on('e', fn)
    b.emit('e')
    expect(fn).not.toHaveBeenCalled()
  })
})

describe('EventEmitter — once() semantics', () => {
  it('once() fires exactly once, then drops to zero listeners', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    bus.once('e', fn)
    bus.emit('e', 1)
    bus.emit('e', 2)
    bus.emit('e', 3)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(1)
    expect(bus.listenerCount('e')).toBe(0)
  })

  it('a once() listener unsubscribed before firing never runs', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    const off = bus.once('e', fn)
    off()
    expect(bus.listenerCount('e')).toBe(0)
    bus.emit('e')
    expect(fn).not.toHaveBeenCalled()
  })

  it('a once() unsubscribe stays idempotent after the listener has fired', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    const off = bus.once('e', fn)
    bus.emit('e') // fires and self-removes
    expect(bus.listenerCount('e')).toBe(0)
    expect(() => off()).not.toThrow() // calling unsubscribe after the fact is a no-op
    expect(bus.listenerCount('e')).toBe(0)
  })

  it('a once() listener that re-emits its own event fires exactly once', () => {
    const bus = new EventEmitter()
    const fn = vi.fn(() => {
      if (fn.mock.calls.length < 5) bus.emit('e') // would loop if not removed first
    })
    bus.once('e', fn)
    bus.emit('e')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('a once() listener that throws is still removed (fires at most once even on error)', () => {
    const bus = new EventEmitter()
    const fn = vi.fn(() => {
      throw new Error('boom')
    })
    bus.once('e', fn)
    expect(() => bus.emit('e')).toThrow('boom')
    expect(bus.listenerCount('e')).toBe(0)
    expect(bus.emit('e')).toBe(false) // nothing left to call
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('EventEmitter — off() & unsubscribe discipline', () => {
  it('off() removes only one of two identical registrations', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    bus.on('e', fn)
    bus.on('e', fn)
    expect(bus.listenerCount('e')).toBe(2)
    bus.off('e', fn)
    expect(bus.listenerCount('e')).toBe(1)
    bus.emit('e')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('the unsubscribe function is idempotent (does not remove a duplicate)', () => {
    const bus = new EventEmitter()
    const fn = vi.fn()
    const off = bus.on('e', fn)
    bus.on('e', fn) // a second, distinct registration of the same fn
    off()
    off() // second call must be a no-op — the surviving registration stays
    expect(bus.listenerCount('e')).toBe(1)
    bus.emit('e')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('off() on a never-registered listener is a harmless no-op returning this', () => {
    const bus = new EventEmitter()
    expect(() => bus.off('e', () => {})).not.toThrow()
    expect(bus.off('e', () => {})).toBe(bus) // returns this for chaining
  })
})

describe('EventEmitter — dispatch integrity during emit', () => {
  it('a listener added during emit runs on the NEXT emit, not the in-progress one', () => {
    const bus = new EventEmitter()
    const late = vi.fn()
    let added = false
    bus.on('e', () => {
      if (!added) {
        added = true
        bus.on('e', late)
      }
    })
    bus.emit('e')
    expect(late).not.toHaveBeenCalled() // snapshot per emit — not seen this round
    bus.emit('e')
    expect(late).toHaveBeenCalledTimes(1)
  })

  it('a listener that unsubscribes itself during emit stops receiving later events', () => {
    const bus = new EventEmitter()
    const fn = vi.fn(() => off())
    const off = bus.on('e', fn)
    bus.emit('e') // fires once, then removes itself
    bus.emit('e')
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('EventEmitter — removeAllListeners()', () => {
  it('removeAllListeners(event) clears only that event and returns this', () => {
    const bus = new EventEmitter()
    const a = vi.fn()
    const b = vi.fn()
    bus.on('a', a)
    bus.on('b', b)
    expect(bus.removeAllListeners('a')).toBe(bus)
    expect(bus.listenerCount('a')).toBe(0)
    expect(bus.listenerCount('b')).toBe(1)
    bus.emit('b')
    expect(b).toHaveBeenCalledTimes(1)
  })

  it('removeAllListeners() with no argument clears every event', () => {
    const bus = new EventEmitter()
    bus.on('a', () => {})
    bus.on('b', () => {})
    bus.removeAllListeners()
    expect(bus.listenerCount('a')).toBe(0)
    expect(bus.listenerCount('b')).toBe(0)
    expect(bus.emit('a')).toBe(false)
  })
})

describe('EventEmitter — validation & purity', () => {
  it('throws a TypeError when the listener is not a function', () => {
    const bus = new EventEmitter()
    expect(() => bus.on('e', 123)).toThrow(TypeError)
    expect(() => bus.once('e', null)).toThrow(TypeError)
    expect(() => bus.off('e', 'nope')).toThrow(TypeError)
  })

  it('forwards an emitted payload by reference without mutating it', () => {
    const bus = new EventEmitter()
    const payload = deepFreeze({ n: 1 })
    let received
    bus.on('e', (p) => {
      received = p
    })
    expect(() => bus.emit('e', payload)).not.toThrow()
    expect(received).toBe(payload) // same reference, unchanged
  })
})
