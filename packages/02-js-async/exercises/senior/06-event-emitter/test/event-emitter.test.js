import { describe, expect, it, vi } from 'vitest'
import { Emitter } from '../src/index.js'

describe('Emitter — dispatch correctness', () => {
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

  it('emit with no args calls listeners with zero arguments', () => {
    const bus = new Emitter()
    let argCount
    bus.on('e', function (...args) {
      argCount = args.length
    })
    bus.emit('e')
    expect(argCount).toBe(0)
  })

  it('two Emitter instances are fully independent (no global state)', () => {
    const a = new Emitter()
    const b = new Emitter()
    const fa = vi.fn()
    const fb = vi.fn()
    a.on('e', fa)
    b.on('e', fb)
    a.emit('e', 1)
    expect(fa).toHaveBeenCalledWith(1)
    expect(fb).not.toHaveBeenCalled()
    expect(b.listenerCount('e')).toBe(1)
    expect(a.eventNames()).toEqual(['e'])
  })
})

describe('Emitter — subscription lifecycle', () => {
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

  it('off() removes a listener and is chainable', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.on('e', listener)
    expect(bus.off('e', listener)).toBe(bus)
    bus.emit('e')
    expect(listener).not.toHaveBeenCalled()
  })

  it('off() with a never-registered listener is a no-op', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.on('e', listener)
    bus.off('e', () => {})
    bus.off('other', listener)
    expect(bus.listenerCount('e')).toBe(1)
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
    expect(bus.removeAllListeners('a')).toBe(bus) // chainable
    bus.emit('a')
    bus.emit('b')
    expect(a).not.toHaveBeenCalled()
    expect(b).toHaveBeenCalledTimes(1)
    expect(bus.removeAllListeners()).toBe(bus)
    bus.emit('b')
    expect(b).toHaveBeenCalledTimes(1)
    expect(bus.eventNames()).toEqual([])
  })

  it('once + manual off before any emit → never fires (off matches the ORIGINAL listener)', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    bus.once('e', listener)
    bus.off('e', listener)
    expect(bus.listenerCount('e')).toBe(0)
    bus.emit('e')
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('Emitter — duplicate registrations & idempotent unsubscribe', () => {
  it('same listener registered twice runs twice; off removes only one (LIFO match)', () => {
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

  it('an on() unsubscribe is idempotent — the second call never removes a surviving duplicate', () => {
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

  it('a once() unsubscribe is idempotent and removes exactly its own registration', () => {
    const bus = new Emitter()
    const listener = vi.fn()
    const off = bus.once('e', listener)
    off()
    off() // second call is a no-op
    expect(bus.listenerCount('e')).toBe(0)
    bus.emit('e')
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('Emitter — snapshot semantics (mid-emit mutation)', () => {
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

  it('a listener that unsubscribes ITSELF mid-emit still completes; gone next emit', () => {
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

  it('unsubscribing a LATER listener mid-emit does not stop it this emit (snapshot wins)', () => {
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

  it('removeAllListeners mid-emit does not stop the in-flight snapshot, but clears the future', () => {
    const bus = new Emitter()
    const calls = []
    bus.on('e', () => {
      calls.push('a')
      bus.removeAllListeners('e') // wipe mid-dispatch
    })
    bus.on('e', () => calls.push('b'))
    bus.emit('e')
    expect(calls).toEqual(['a', 'b']) // both snapshotted listeners still ran
    expect(bus.eventNames()).toEqual([]) // future is cleared
    bus.emit('e')
    expect(calls).toEqual(['a', 'b'])
  })
})

describe('Emitter — once carve-out (at-most-once ever)', () => {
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

  it('a once consumed by a NESTED emit is skipped by the outer emit that snapshotted it', () => {
    const bus = new Emitter()
    const calls = []
    let nested = false
    bus.on('e', () => {
      // first listener triggers ONE nested emit that consumes the once below
      if (!nested) {
        nested = true
        bus.emit('e')
      }
    })
    bus.once('e', () => calls.push('once'))
    bus.emit('e')
    expect(calls).toEqual(['once']) // fired exactly once despite being in two snapshots
  })

  it('a once manually off\'d mid-emit is skipped even though it was snapshotted', () => {
    const bus = new Emitter()
    const calls = []
    const later = () => calls.push('later-once')
    bus.on('e', () => {
      calls.push('first')
      bus.off('e', later) // remove the once before the snapshot reaches it
    })
    bus.once('e', later)
    bus.emit('e')
    expect(calls).toEqual(['first']) // the once was skipped
  })
})

describe("Emitter — 'error' convention", () => {
  it("emit('error') with zero listeners throws the passed error", () => {
    const bus = new Emitter()
    const boom = new Error('boom')
    expect(() => bus.emit('error', boom)).toThrow(boom)
  })

  it("emit('error') with no argument and no listeners throws a fresh Error, but a listener silences it", () => {
    const bus = new Emitter()
    const thrown = (() => {
      try {
        bus.emit('error')
      } catch (err) {
        return err
      }
    })()
    expect(thrown).toBeInstanceOf(Error)
    expect(thrown.message).not.toBe('Not implemented') // a fresh 'error' Error, not the stub
    const handler = vi.fn()
    bus.on('error', handler) // with a listener, 'error' is delivered, not thrown
    expect(() => bus.emit('error')).not.toThrow()
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it("emit('error') with a listener delivers normally and returns true", () => {
    const bus = new Emitter()
    const handler = vi.fn()
    bus.on('error', handler)
    const boom = new Error('handled')
    expect(bus.emit('error', boom)).toBe(true)
    expect(handler).toHaveBeenCalledWith(boom)
  })
})

describe('Emitter — listener exceptions', () => {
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
})

describe('Emitter — keys, generality & no-leak', () => {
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

  it('deletes the internal entry when the last listener is removed (no empty-array leaks)', () => {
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

  it('a once firing removes its event from eventNames() (no lingering key)', () => {
    const bus = new Emitter()
    bus.once('e', () => {})
    expect(bus.eventNames()).toEqual(['e'])
    bus.emit('e')
    expect(bus.eventNames()).toEqual([])
    expect(bus.listenerCount('e')).toBe(0)
  })
})

describe('Emitter — input validation', () => {
  it('on/once/off throw a TypeError when the listener is not a function', () => {
    const bus = new Emitter()
    expect(() => bus.on('e', null)).toThrow(TypeError)
    expect(() => bus.once('e', 'nope')).toThrow(TypeError)
    expect(() => bus.off('e', undefined)).toThrow(TypeError)
  })
})
