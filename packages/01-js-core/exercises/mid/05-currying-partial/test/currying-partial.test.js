import { describe, expect, it } from 'vitest'
import { curry, partial, partialRight } from '../src/index.js'

const add3 = (a, b, c) => a + b + c
const greet = (greeting, name) => `${greeting}, ${name}!`

describe('currying-partial — normal cases', () => {
  it('curry collects arguments one group at a time', () => {
    const curried = curry(add3)
    expect(curried(1)(2)(3)).toBe(6)
  })

  it('curry accepts grouped arguments', () => {
    const curried = curry(add3)
    expect(curried(1, 2)(3)).toBe(6)
    expect(curried(1)(2, 3)).toBe(6)
  })

  it('partial binds arguments to the front', () => {
    expect(partial(greet, 'Hello')('Ada')).toBe('Hello, Ada!')
  })

  it('partialRight binds arguments to the end', () => {
    expect(partialRight(greet, 'Ada')('Hello')).toBe('Hello, Ada!')
  })

  it('partial can bind multiple leading arguments', () => {
    const label = (a, b, c) => `${a}-${b}-${c}`
    expect(partial(label, 'x', 'y')('z')).toBe('x-y-z')
  })
})

describe('currying-partial — edge cases', () => {
  it('curry accepts all arguments at once', () => {
    expect(curry(add3)(1, 2, 3)).toBe(6)
  })

  it('curry supplies arguments strictly one at a time', () => {
    const curried = curry((a, b, c, d) => a + b + c + d)
    expect(curried(1)(2)(3)(4)).toBe(10)
  })

  it('curry of a unary function invokes on the first call', () => {
    const double = curry((n) => n * 2)
    expect(double(5)).toBe(10)
  })

  it('curry handles extra arguments beyond the arity', () => {
    // add3 has arity 3; a fourth argument is ignored by add3 itself.
    expect(curry(add3)(1, 2, 3, 4)).toBe(6)
    expect(curry(add3)(1)(2, 3, 99)).toBe(6)
  })

  it('separate curried functions do not share state', () => {
    const curried = curry(add3)
    const a = curried(1)
    const b = curried(10)
    expect(a(2)(3)).toBe(6)
    expect(b(20)(30)).toBe(60)
  })

  it('partial with zero preset args behaves like the original', () => {
    expect(partial(greet)('Hi', 'Bob')).toBe('Hi, Bob!')
  })

  it('partialRight with zero preset args behaves like the original', () => {
    expect(partialRight(greet)('Hi', 'Bob')).toBe('Hi, Bob!')
  })
})
