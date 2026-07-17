import { describe, expect, it, vi } from 'vitest'
import { myApply, myBind, myCall } from '../src/index.js'

function greet(greeting, punct) {
  return `${greeting}, ${this.name}${punct}`
}

describe('bind-call-apply — normal cases', () => {
  it('myCall invokes with the given this and arguments', () => {
    expect(myCall(greet, { name: 'Ada' }, 'Hello', '!')).toBe('Hello, Ada!')
  })

  it('myCall forwards the return value and works with zero extra args', () => {
    const whoami = function () {
      return this.id
    }
    expect(myCall(whoami, { id: 7 })).toBe(7)
  })

  it('myApply spreads an arguments array', () => {
    expect(myApply(greet, { name: 'Alan' }, ['Hi', '?'])).toBe('Hi, Alan?')
  })

  it('myApply treats null/undefined argsArray as zero arguments', () => {
    const count = function (...args) {
      return args.length
    }
    expect(myApply(count, {}, null)).toBe(0)
    expect(myApply(count, {}, undefined)).toBe(0)
    expect(myApply(count, {})).toBe(0)
  })

  it('myBind fixes the this value', () => {
    const bound = myBind(greet, { name: 'Grace' })
    expect(bound('Hey', '.')).toBe('Hey, Grace.')
  })

  it('myBind supports partial application; later args are appended', () => {
    const bound = myBind(greet, { name: 'Grace' }, 'Hey')
    expect(bound('...')).toBe('Hey, Grace...')

    const join = myBind(function (...args) {
      return args.join('-')
    }, null, 'a', 'b')
    expect(join('c', 'd')).toBe('a-b-c-d')
  })

  it('a bound function is reusable and does not accumulate arguments', () => {
    const fn = vi.fn(function (x) {
      return [this.base, x]
    })
    const bound = myBind(fn, { base: 10 })
    expect(bound(1)).toEqual([10, 1])
    expect(bound(2)).toEqual([10, 2])
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('bind-call-apply — edge cases', () => {
  it('null and undefined thisArg become globalThis', () => {
    const self = function () {
      return this
    }
    expect(myCall(self, null)).toBe(globalThis)
    expect(myCall(self, undefined)).toBe(globalThis)
    expect(myApply(self, null, [])).toBe(globalThis)
    expect(myBind(self, null)()).toBe(globalThis)
  })

  it('a primitive number thisArg is boxed into a Number wrapper', () => {
    const inspect = function () {
      return { type: typeof this, isNumber: this instanceof Number, value: this.valueOf() }
    }
    expect(myCall(inspect, 42)).toEqual({ type: 'object', isNumber: true, value: 42 })
  })

  it('a primitive string thisArg is boxed into a String wrapper', () => {
    const inspect = function () {
      return { isString: this instanceof String, value: this.valueOf(), len: this.length }
    }
    expect(myCall(inspect, 'abc')).toEqual({ isString: true, value: 'abc', len: 3 })
  })

  it('leaves the receiver exactly as it found it (string and symbol keys)', () => {
    const existing = Symbol('existing')
    const obj = { name: 'x', [existing]: 1 }
    const before = Reflect.ownKeys(obj)

    myCall(function () {}, obj)
    myApply(function () {}, obj, [1, 2])
    myBind(function () {}, obj)()

    expect(Reflect.ownKeys(obj)).toEqual(before)
    expect(obj.name).toBe('x')
    expect(obj[existing]).toBe(1)
  })

  it('does not collide with existing symbol-keyed properties', () => {
    const existing = Symbol('existing')
    const obj = { [existing]: 'still here' }
    const result = myCall(function () {
      return this[existing]
    }, obj)
    expect(result).toBe('still here')
    expect(obj[existing]).toBe('still here')
  })

  it('cleans up the temporary property even when fn throws', () => {
    const obj = { safe: true }
    const before = Reflect.ownKeys(obj)
    expect(() =>
      myCall(function () {
        throw new Error('boom')
      }, obj),
    ).toThrow('boom')
    expect(Reflect.ownKeys(obj)).toEqual(before)

    expect(() => myApply(function () {
      throw new Error('boom')
    }, obj, [])).toThrow('boom')
    expect(Reflect.ownKeys(obj)).toEqual(before)
  })

  it('myApply accepts an array-like argsArray', () => {
    const argsLike = { length: 2, 0: 'a', 1: 'b' }
    const join = function (...args) {
      return args.join('+')
    }
    expect(myApply(join, null, argsLike)).toBe('a+b')
  })

  it('new on a bound function ignores thisArg and constructs the original', () => {
    function Point(x, y) {
      this.x = x
      this.y = y
    }
    const boundThis = {}
    const MakeX1 = myBind(Point, boundThis, 1)

    const p = new MakeX1(2)
    expect(p.x).toBe(1)
    expect(p.y).toBe(2)
    expect(p instanceof Point).toBe(true)
    expect(Object.getPrototypeOf(p)).toBe(Point.prototype)
    // The bound thisArg must be untouched by construction.
    expect(Object.keys(boundThis)).toEqual([])
  })

  it('new works through a doubly-bound function', () => {
    function Vec(x, y, z) {
      this.coords = [x, y, z]
    }
    const Bound = myBind(myBind(Vec, null, 1), null, 2)
    const v = new Bound(3)
    expect(v.coords).toEqual([1, 2, 3])
    expect(v instanceof Vec).toBe(true)
  })

  it('binding an already-bound function: innermost thisArg wins, partials compose', () => {
    function whoAmI(...args) {
      return { id: this.id, args }
    }
    const first = myBind(whoAmI, { id: 'first' }, 1)
    const second = myBind(first, { id: 'second' }, 2)
    expect(second(3)).toEqual({ id: 'first', args: [1, 2, 3] })
  })

  it('new on a bound arrow function throws a TypeError (call still works)', () => {
    const bound = myBind(() => 'called', null)
    expect(bound()).toBe('called')
    expect(() => new bound()).toThrow(TypeError)
  })

  it('all three throw TypeError when fn is not a function', () => {
    expect(() => myCall(null, {})).toThrow(TypeError)
    expect(() => myApply(42, {}, [])).toThrow(TypeError)
    expect(() => myBind('not a function', {})).toThrow(TypeError)
  })
})
