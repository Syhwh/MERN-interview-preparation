import { beforeEach, describe, expect, it } from 'vitest'
import { Calculator, instrumentation } from '#ex/mid/14-method-decorators'

beforeEach(() => {
  instrumentation.reset()
})

describe('method-decorators — normal cases', () => {
  it('@logged records the call and preserves the return value', () => {
    const calc = new Calculator()
    expect(calc.add(2, 3)).toBe(5)
    expect(instrumentation.calls).toEqual([{ method: 'add', args: [2, 3] }])
  })

  it('@logged records each call in order', () => {
    const calc = new Calculator()
    calc.add(1, 1)
    calc.add(2, 2)
    expect(instrumentation.calls.map((c) => c.args)).toEqual([
      [1, 1],
      [2, 2],
    ])
  })

  it('@measure records a duration and preserves the return value', () => {
    const calc = new Calculator()
    expect(calc.multiply(4, 5)).toBe(20)
    expect(instrumentation.measures).toHaveLength(1)
    const [record] = instrumentation.measures
    expect(record?.method).toBe('multiply')
    expect(typeof record?.ms).toBe('number')
    expect(record?.ms).toBeGreaterThanOrEqual(0)
  })

  it('@memoize caches by the first argument', () => {
    const calc = new Calculator()
    expect(calc.square(4)).toBe(16)
    expect(calc.square(4)).toBe(16)
    expect(calc.squareComputations).toBe(1) // computed once
  })

  it('@memoize recomputes for a different argument', () => {
    const calc = new Calculator()
    calc.square(4)
    calc.square(5)
    expect(calc.square(5)).toBe(25)
    expect(calc.squareComputations).toBe(2)
  })
})

describe('method-decorators — edge cases', () => {
  it('@memoize caches are per-instance', () => {
    const a = new Calculator()
    const b = new Calculator()
    a.square(3)
    a.square(3)
    b.square(3)
    expect(a.squareComputations).toBe(1)
    expect(b.squareComputations).toBe(1)
  })

  it('decorated methods keep `this` bound to the instance', () => {
    const calc = new Calculator()
    // square mutates instance state via `this` — proves the wrapper forwards this
    calc.square(2)
    expect(calc.squareComputations).toBe(1)
  })

  it('@logged and @memoize compose independently across methods', () => {
    const calc = new Calculator()
    calc.add(1, 2)
    calc.square(9)
    calc.square(9)
    expect(instrumentation.calls).toEqual([{ method: 'add', args: [1, 2] }])
    expect(calc.squareComputations).toBe(1)
  })

  it('instrumentation.reset clears the sink', () => {
    const calc = new Calculator()
    calc.add(1, 1)
    instrumentation.reset()
    expect(instrumentation.calls).toEqual([])
    expect(instrumentation.measures).toEqual([])
  })
})
