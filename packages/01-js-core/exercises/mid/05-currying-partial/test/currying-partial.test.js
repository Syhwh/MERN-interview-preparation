import { describe, expect, it } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import { curry, partial, partialRight } from '../src/index.js'

const add3 = (a, b, c) => a + b + c
const greet = (greeting, name) => `${greeting}, ${name}!`

describe('curry', () => {
  describe('correctness', () => {
    it('collects arguments one at a time', () => {
      expect(curry(add3)(1)(2)(3)).toBe(6)
    })
    it('accepts arguments in arbitrary groupings', () => {
      const curried = curry(add3)
      expect(curried(1, 2)(3)).toBe(6)
      expect(curried(1)(2, 3)).toBe(6)
      expect(curried(1, 2, 3)).toBe(6)
    })
    it('works across several arities (2, 4)', () => {
      expect(curry((a, b) => a * b)(3)(4)).toBe(12)
      expect(curry((a, b, c, d) => a + b + c + d)(1)(2)(3)(4)).toBe(10)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('a unary function invokes on the first call', () => {
      const double = curry((n) => n * 2)
      expect(double(5)).toBe(10)
    })
    it('arity 0 invokes immediately (returns the value, not a function)', () => {
      expect(curry(() => 42)).toBe(42)
    })
    it('reads arity from fn.length, excluding default params', () => {
      const withDefault = curry((a, b, c = 5) => a + b + c)
      expect(withDefault(1)(2)).toBe(8)
    })
    it('a rest-param function resolves at length 1 and receives the extras', () => {
      const collect = curry((a, ...rest) => [a, ...rest])
      expect(collect(1, 2, 3)).toEqual([1, 2, 3])
    })
    it('extra arguments beyond the arity are forwarded, not dropped', () => {
      expect(curry(add3)(1, 2, 3, 4)).toBe(6)
      expect(curry(add3)(1)(2, 3, 99)).toBe(6)
    })
    it('observably forwards extra arguments on a later resolving call', () => {
      const collect = (a, b, ...extras) => [a, b, ...extras]
      expect(curry(collect)(1)(2, 3, 4)).toEqual([1, 2, 3, 4])
    })
  })

  describe('independence & determinism (no shared accumulator)', () => {
    it('separate curried branches do not share state', () => {
      const curried = curry(add3)
      const a = curried(1)
      const b = curried(10)
      expect(a(2)(3)).toBe(6)
      expect(b(20)(30)).toBe(60)
    })
    it('a saved intermediate partial is reusable and yields a stable result', () => {
      const curried = curry(add3)
      const from1 = curried(1)
      expect(from1(2)(3)).toBe(6)
      // reusing the same partial must not have mutated a shared accumulator
      expect(from1(20)(30)).toBe(51)
      expect(from1(2)(3)).toBe(6)
    })
    it('is deterministic across repeated full applications', () => {
      const curried = curry(add3)
      expectDeterministic(() => curried(1)(2)(3))
    })
  })
})

describe('partial', () => {
  describe('correctness', () => {
    it('binds a single argument to the front', () => {
      expect(partial(greet, 'Hello')('Ada')).toBe('Hello, Ada!')
    })
    it('binds multiple leading arguments', () => {
      const label = (a, b, c) => `${a}-${b}-${c}`
      expect(partial(label, 'x', 'y')('z')).toBe('x-y-z')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('with zero preset args behaves like the original', () => {
      expect(partial(greet)('Hi', 'Bob')).toBe('Hi, Bob!')
    })
    it('forwards extra later args faithfully', () => {
      const join = (...xs) => xs.join(',')
      expect(partial(join, 'a')('b', 'c', 'd')).toBe('a,b,c,d')
    })
    it('preserves argument values (including undefined) in order', () => {
      const tag = (a, b) => [a, b]
      expect(partial(tag, undefined)('x')).toEqual([undefined, 'x'])
    })
    it('invokes the original function again with different later arguments', () => {
      const greetHello = partial(greet, 'Hello')
      expect(greetHello('Ada')).toBe('Hello, Ada!')
      expect(greetHello('Bob')).toBe('Hello, Bob!')
    })
  })

  describe('independence', () => {
    it('two partials over the same fn are independent', () => {
      const p1 = partial(greet, 'Hi')
      const p2 = partial(greet, 'Yo')
      expect(p1('Ada')).toBe('Hi, Ada!')
      expect(p2('Ada')).toBe('Yo, Ada!')
    })
    it('is deterministic across repeated calls', () => {
      const p = partial(greet, 'Hello')
      expectDeterministic(p, 'Ada')
    })
  })
})

describe('partialRight', () => {
  describe('correctness', () => {
    it('binds a single argument to the end', () => {
      expect(partialRight(greet, 'Ada')('Hello')).toBe('Hello, Ada!')
    })
    it('places later args first, then presets in original order', () => {
      const label = (a, b, c) => `${a}-${b}-${c}`
      expect(partialRight(label, 'y', 'z')('x')).toBe('x-y-z')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('with zero preset args behaves like the original', () => {
      expect(partialRight(greet)('Hi', 'Bob')).toBe('Hi, Bob!')
    })
    it('forwards multiple later args before the presets', () => {
      const join = (...xs) => xs.join(',')
      expect(partialRight(join, 'y', 'z')('a', 'b')).toBe('a,b,y,z')
    })
    it('invokes the original function again with different later arguments', () => {
      const greetAda = partialRight(greet, 'Ada')
      expect(greetAda('Hello')).toBe('Hello, Ada!')
      expect(greetAda('Welcome')).toBe('Welcome, Ada!')
    })
  })

  describe('independence', () => {
    it('two partialRights over the same fn are independent', () => {
      const p1 = partialRight(greet, 'Ada')
      const p2 = partialRight(greet, 'Bob')
      expect(p1('Hi')).toBe('Hi, Ada!')
      expect(p2('Hi')).toBe('Hi, Bob!')
    })
    it('is deterministic across repeated calls', () => {
      const p = partialRight(greet, 'Ada')
      expectDeterministic(p, 'Hello')
    })
  })
})
