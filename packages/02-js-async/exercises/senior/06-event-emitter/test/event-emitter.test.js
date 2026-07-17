import { describe, expect, it, vi } from 'vitest'
import { Emitter } from '../src/index.js'

describe('event emitter — normal cases', () => {
  it('delivers emitted args to a registered listener', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.on('job', listener)
    bus.emit('job', 42, 'ok')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(42, 'ok')
  })

  it('emit returns true when there were listeners, false when not', () => {
    const bus = new Emitter()
    expect(bus.emit('nothing')).toBe(false)
    bus.on('something', () => {})
    expect(bus.emit('something')).toBe(true)
    expect(bus.emit('nothing')).toBe(false)
  })

  it('invokes listeners in registration order with the emitter as `this`', () => {
    const bus = new Emitter()
    const order = []
    bus.on('e', function () {
      order.push(['first', this])
    })
    bus.on('e', function () {
      order.push(['second', this])
    })
    bus.emit('e')
    expect(order.map(([name]) => name)).toEqual(['first', 'second'])
    expect(order[0][1]).toBe(bus)
    expect(order[1][1]).toBe(bus)
  })

  it('on() returns an unsubscribe function', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    const off = bus.on('e', listener)
    bus.emit('e')
    off()
    bus.emit('e')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('once() fires exactly once, then is gone', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.once('boot', listener)
    expect(bus.listenerCount('boot')).toBe(1)
    bus.emit('boot', 'a')
    bus.emit('boot', 'b')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith('a')
    expect(bus.listenerCount('boot')).toBe(0)
  })

  it('off() removes a listener', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.on('e', listener)
    expect(bus.off('e', listener)).toBe(bus) // chainable
    bus.emit('e')
    expect(listener).not.toHaveBeenCalled()
  })

  it('listenerCount() reflects registrations', () => {
    const bus = new Emitter()
    expect(bus.listenerCount('e')).toBe(0)
    const a = () => {}
    bus.on('e', a)
    bus.once('e', () => {})
    expect(bus.listenerCount('e')).toBe(2)
    bus.off('e', a)
    expect(bus.listenerCount('e')).toBe(1)
  })

  it('removeAllListeners(event) clears one event; removeAllListeners() clears all', () => {
    const bus = new Emitter()
    const a = vi.fn()
    const b = vi.fn()
    bus.on('a', a)
    bus.on('b', b)
    bus.removeAllListeners('a')
    bus.emit('a')
    bus.emit('b')
    expect(a).not.toHaveBeenCalled()
    expect(b).toHaveBeenCalledTimes(1)
    expect(bus.removeAllListeners()).toBe(bus)
    bus.emit('b')
    expect(b).toHaveBeenCalledTimes(1)
    expect(bus.eventNames()).toEqual([])
  })

  it('supports symbol event keys, distinct from string keys', () => {
    const bus = new Emitter()
    const sym = Symbol('tick')
    const symListener = vi.fn()
    const strListener = vi.fn()
    bus.on(sym, symListener)
    bus.on('tick', strListener)
    bus.emit(sym, 1)
    expect(symListener).toHaveBeenCalledWith(1)
    expect(strListener).not.toHaveBeenCalled()
    expect(bus.eventNames()).toContain(sym)
    expect(bus.eventNames()).toContain('tick')
  })
})

describe('event emitter — edge cases', () => {
  it('same listener registered twice runs twice; off removes only one', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.on('e', listener)
    bus.on('e', listener)
    bus.emit('e')
    expect(listener).toHaveBeenCalledTimes(2)
    bus.off('e', listener)
    expect(bus.listenerCount('e')).toBe(1)
    bus.emit('e')
    expect(listener).toHaveBeenCalledTimes(3)
    bus.off('e', listener)
    expect(bus.listenerCount('e')).toBe(0)
  })

  it('an unsubscribe function is idempotent — it never removes a surviving duplicate', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    const offFirst = bus.on('e', listener)
    bus.on('e', listener) // duplicate registration
    offFirst()
    offFirst() // second call must NOT remove the duplicate
    expect(bus.listenerCount('e')).toBe(1)
    bus.emit('e')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('a listener subscribed during emit is not called in the current emit', () => {
    const bus = new Emitter()
    const late = vi.fn()
    bus.on('e', () => {
      bus.on('e', late)
    })
    bus.emit('e')
    expect(late).not.toHaveBeenCalled()
    bus.emit('e')
    expect(late).toHaveBeenCalledTimes(1)
  })

  it('a listener that unsubscribes itself mid-emit still completes; gone next emit', () => {
    const bus = new Emitter()
    const calls = []
    const off = bus.on('e', () => {
      calls.push('self-removing')
      off()
    })
    bus.on('e', () => calls.push('after'))
    bus.emit('e')
    expect(calls).toEqual(['self-removing', 'after'])
    bus.emit('e')
    expect(calls).toEqual(['self-removing', 'after', 'after'])
  })

  it('unsubscribing a LATER listener mid-emit does not stop it this emit (snapshot)', () => {
    const bus = new Emitter()
    const calls = []
    let offLater
    bus.on('e', () => {
      calls.push('first')
      offLater()
    })
    offLater = bus.on('e', () => calls.push('later'))
    bus.emit('e')
    expect(calls).toEqual(['first', 'later']) // snapshot wins over mid-emit removal
    bus.emit('e')
    expect(calls).toEqual(['first', 'later', 'first']) // removal holds for the future
  })

  it('a once listener that recursively emits its own event does not re-fire itself', () => {
    const bus = new Emitter()
    let depth = 0
    bus.once('e', () => {
      depth += 1
      if (depth > 3) return // safety valve if the implementation is wrong
      bus.emit('e')
    })
    bus.emit('e')
    expect(depth).toBe(1)
  })

  it("emit('error') with zero listeners throws the error", () => {
    const bus = new Emitter()
    const boom = new Error('boom')
    expect(() => bus.emit('error', boom)).toThrow(boom)
    expect(() => bus.emit('error')).toThrow(Error) // even with no argument
  })

  it("emit('error') with a listener delivers normally and returns true", () => {
    const bus = new Emitter()
    const handler = vi.fn()
    bus.on('error', handler)
    const boom = new Error('handled')
    expect(bus.emit('error', boom)).toBe(true)
    expect(handler).toHaveBeenCalledWith(boom)
  })

  it('a throwing listener propagates, skips the rest, and once-cleanup holds', () => {
    const bus = new Emitter()
    const after = vi.fn()
    bus.once('e', () => {
      throw new Error('listener boom')
    })
    bus.on('e', after)
    expect(() => bus.emit('e')).toThrow('listener boom')
    expect(after).not.toHaveBeenCalled() // Node-like: exception stops the dispatch
    // The throwing once listener was deregistered before invocation.
    expect(bus.listenerCount('e')).toBe(1)
    bus.emit('e')
    expect(after).toHaveBeenCalledTimes(1)
  })

  it('off() with a never-registered listener is a no-op', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.on('e', listener)
    bus.off('e', () => {})
    bus.off('other', listener)
    expect(bus.listenerCount('e')).toBe(1)
  })

  it('once + manual off before any emit → never fires', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.once('e', listener)
    bus.off('e', listener) // must match by the ORIGINAL listener
    expect(bus.listenerCount('e')).toBe(0)
    bus.emit('e')
    expect(listener).not.toHaveBeenCalled()
  })

  it('emit with no args calls listeners with zero arguments', () => {
    const bus = new Emitter()
    let argCount
    bus.on('e', function (...args) {
      argCount = args.length
    })
    bus.emit('e')
    expect(argCount).toBe(0)
  })

  it('deletes the internal entry when the last listener is removed (no leaks)', () => {
    const bus = new Emitter()
    const sym = Symbol('s')
    const a = () => {}
    const offA = bus.on('a', a)
    bus.once('b', () => {})
    bus.on(sym, a)
    expect(new Set(bus.eventNames())).toEqual(new Set(['a', 'b', sym]))

    offA() // last 'a' listener → entry gone
    bus.emit('b') // once fired → entry gone
    bus.off(sym, a) // last sym listener → entry gone
    expect(bus.eventNames()).toEqual([])
    expect(bus.listenerCount('a')).toBe(0)
  })

  it('throws TypeError when the listener is not a function', () => {
    const bus = new Emitter()
    expect(() => bus.on('e', null)).toThrow(TypeError)
    expect(() => bus.once('e', 'nope')).toThrow(TypeError)
    expect(() => bus.off('e', undefined)).toThrow(TypeError)
  })
})
