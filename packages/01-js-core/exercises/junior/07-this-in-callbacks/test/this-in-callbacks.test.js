import { describe, expect, it } from 'vitest'
import { bindAll, makeTimer } from '../src/index.js'

describe('makeTimer', () => {
  it('starts at 0 and returns the new count on each tick', () => {
    const t = makeTimer()
    expect(t.n).toBe(0)
    expect(t.tick()).toBe(1)
    expect(t.tick()).toBe(2)
  })
  it('keeps the object field n in sync with the ticks', () => {
    const t = makeTimer()
    t.tick()
    t.tick()
    t.tick()
    expect(t.n).toBe(3)
  })
  it('keeps working when tick is detached from the object', () => {
    // This is the whole point: a `this.n += 1` method would throw or NaN here because the
    // detached call has no receiver. Closing over the timer must survive extraction.
    const t = makeTimer()
    const { tick } = t
    expect(tick()).toBe(1)
    expect(tick()).toBe(2)
    expect(t.n).toBe(2)
  })
  it('works when tick is passed as a callback', () => {
    const t = makeTimer()
    ;[0, 0, 0].forEach(t.tick)
    expect(t.n).toBe(3)
  })
  it('gives each timer its own independent count', () => {
    const a = makeTimer()
    const b = makeTimer()
    a.tick()
    a.tick()
    b.tick()
    expect(a.n).toBe(2)
    expect(b.n).toBe(1)
  })
})

describe('bindAll', () => {
  const makeCounter = () => ({
    count: 0,
    inc() {
      this.count += 1
      return this.count
    },
    reset() {
      this.count = 0
      return this.count
    },
  })

  it('binds a method so it keeps its receiver when detached', () => {
    const counter = makeCounter()
    bindAll(counter, ['inc'])
    const { inc } = counter
    inc()
    inc()
    expect(counter.count).toBe(2)
  })
  it('binds every listed method', () => {
    const counter = makeCounter()
    bindAll(counter, ['inc', 'reset'])
    const { inc, reset } = counter
    inc()
    inc()
    expect(counter.count).toBe(2)
    reset()
    expect(counter.count).toBe(0)
  })
  it('mutates in place and returns the same object reference', () => {
    const counter = makeCounter()
    const returned = bindAll(counter, ['inc'])
    expect(returned).toBe(counter)
  })
  it('throws a TypeError when a named property is not a function', () => {
    const obj = { a: 1, run() {} }
    expect(() => bindAll(obj, ['a'])).toThrow(TypeError)
  })
  it('throws a TypeError when a named property does not exist', () => {
    const obj = { run() {} }
    expect(() => bindAll(obj, ['missing'])).toThrow(TypeError)
  })
})
