import { describe, expect, it, vi } from 'vitest'
import { EventEmitter } from '../src/index.js'

describe('EventEmitter — normal cases', () => {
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

describe('EventEmitter — edge cases', () => {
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

  it('off() on a never-registered listener is a harmless no-op', () => {
    const bus = new EventEmitter()
    expect(() => bus.off('e', () => {})).not.toThrow()
    expect(bus.off('e', () => {})).toBe(bus) // returns this for chaining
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

  it('removeAllListeners(event) clears only that event', () => {
    const bus = new EventEmitter()
    const a = vi.fn()
    const b = vi.fn()
    bus.on('a', a)
    bus.on('b', b)
    bus.removeAllListeners('a')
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

  it('throws a TypeError when the listener is not a function', () => {
    const bus = new EventEmitter()
    expect(() => bus.on('e', 123)).toThrow(TypeError)
    expect(() => bus.once('e', null)).toThrow(TypeError)
    expect(() => bus.off('e', 'nope')).toThrow(TypeError)
  })
})
