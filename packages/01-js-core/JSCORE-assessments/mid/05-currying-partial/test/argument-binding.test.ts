/**
 * Evaluator-owned tests added by Codex for assessment 05.
 * Do not edit these tests while completing the assessment.
 */
import { describe, expect, it, vi } from 'vitest'
import { bindAround, curryN } from '../src/index'

describe('bindAround', () => {
  it('places left, later, and right arguments in that order', () => {
    const join = (...values: string[]) => values.join('|')
    const wrapped = bindAround(join, ['left-1', 'left-2'], ['right-1'])

    expect(wrapped('middle-1', 'middle-2')).toBe(
      'left-1|left-2|middle-1|middle-2|right-1',
    )
  })

  it('works when any argument group is empty', () => {
    const collect = (...values: unknown[]) => values

    expect(bindAround(collect, [], [])()).toEqual([])
    expect(bindAround(collect, ['left'], [])()).toEqual(['left'])
    expect(bindAround(collect, [], ['right'])()).toEqual(['right'])
  })

  it('preserves undefined and forwards the call-site receiver', () => {
    function describe(this: { prefix: string }, ...values: unknown[]) {
      return [this.prefix, ...values]
    }

    const wrapped = bindAround(describe, [undefined], ['right'])
    const receiver = { prefix: 'ctx', wrapped }

    expect(receiver.wrapped('middle')).toEqual([
      'ctx',
      undefined,
      'middle',
      'right',
    ])
  })

  it('is reusable and does not cache the first result', () => {
    const fn = vi.fn((...values: string[]) => values.join(':'))
    const wrapped = bindAround(fn, ['left'], ['right'])

    expect(wrapped('first')).toBe('left:first:right')
    expect(wrapped('second')).toBe('left:second:right')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not mutate frozen left or right arrays', () => {
    const left = Object.freeze(['left'])
    const right = Object.freeze(['right'])
    const wrapped = bindAround((...values: string[]) => values, left, right)

    expect(wrapped('middle')).toEqual(['left', 'middle', 'right'])
    expect(left).toEqual(['left'])
    expect(right).toEqual(['right'])
  })
})

describe('curryN', () => {
  it('rejects a required count that is negative or non-integer', () => {
    expect(() => curryN(-1, () => undefined)).toThrow(RangeError)
    expect(() => curryN(1.5, () => undefined)).toThrow(RangeError)
  })

  it('invokes immediately when the required count is zero', () => {
    const fn = vi.fn(() => ({ ready: true }))

    const result = curryN(0, fn)

    expect(result).toEqual({ ready: true })
    expect(fn).toHaveBeenCalledOnce()
  })

  it('uses requiredCount rather than fn.length', () => {
    const fn = vi.fn((...values: number[]) => values)
    expect(fn.length).toBe(0)

    const curried = curryN(3, fn)
    expect(curried(1)(2)(3)).toEqual([1, 2, 3])
    expect(fn).toHaveBeenCalledOnce()
  })

  it('accepts arbitrary groupings and forwards observable extras', () => {
    const list = (...values: number[]) => values
    const curried = curryN(3, list)

    expect(curried(1, 2)(3, 4)).toEqual([1, 2, 3, 4])
    expect(curried(10)(20, 30)).toEqual([10, 20, 30])
  })

  it('allows empty calls without losing collected arguments', () => {
    const list = (...values: number[]) => values
    const curried = curryN(2, list)

    expect(curried()(1)()(2)).toEqual([1, 2])
  })

  it('keeps reusable intermediate collectors immutable and independent', () => {
    const add3 = (a: number, b: number, c: number) => a + b + c
    const curried = curryN(3, add3)
    const fromOne = curried(1)

    expect(fromOne(2)(3)).toBe(6)
    expect(fromOne(20)(30)).toBe(51)
    expect(fromOne(2)(3)).toBe(6)
  })

  it('keeps separate curryN instances independent', () => {
    const list = (...values: number[]) => values
    const first = curryN(2, list)
    const second = curryN(2, list)

    const firstFromOne = first(1)
    const secondFromTen = second(10)

    expect(firstFromOne(2)).toEqual([1, 2])
    expect(secondFromTen(20)).toEqual([10, 20])
  })
})
