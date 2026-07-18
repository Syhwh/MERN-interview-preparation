import { describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { myApply, myBind, myCall } from '../src/index.js'

function greet(greeting, punct) {
  return `${greeting}, ${this.name}${punct}`
}

// ---------------------------------------------------------------------------
// Layer 1 — Correctness
// ---------------------------------------------------------------------------
describe('myCall — correctness', () => {
  it('invokes with the given this and arguments, returning fn’s value', () => {
    expect(myCall(greet, { name: 'Ada' }, 'Hello', '!')).toBe('Hello, Ada!')
  })

  it('works with zero extra args and forwards the return value', () => {
    const whoami = function () {
      return this.id
    }
    expect(myCall(whoami, { id: 7 })).toBe(7)
  })

  it('passes several distinct argument lists through faithfully', () => {
    const sum = function (...xs) {
      return xs.reduce((a, b) => a + b, this.base)
    }
    expect(myCall(sum, { base: 0 }, 1, 2, 3)).toBe(6)
    expect(myCall(sum, { base: 10 }, 4, 5)).toBe(19)
    expect(myCall(sum, { base: -1 })).toBe(-1)
  })
})

describe('myApply — correctness', () => {
  it('spreads an arguments array', () => {
    expect(myApply(greet, { name: 'Alan' }, ['Hi', '?'])).toBe('Hi, Alan?')
  })

  it('treats null/undefined/missing argsArray as zero arguments', () => {
    const count = function (...args) {
      return args.length
    }
    expect(myApply(count, {}, null)).toBe(0)
    expect(myApply(count, {}, undefined)).toBe(0)
    expect(myApply(count, {})).toBe(0)
  })

  it('accepts an array-like argsArray ({ length, 0, 1, … })', () => {
    const join = function (...args) {
      return args.join('+')
    }
    expect(myApply(join, null, { length: 2, 0: 'a', 1: 'b' })).toBe('a+b')
    // A length beyond present indices fills the gaps with undefined, like native.
    expect(myApply(join, null, { length: 3, 0: 'a', 2: 'c' })).toBe('a++c')
  })
})

describe('myBind — correctness', () => {
  it('fixes the this value', () => {
    const bound = myBind(greet, { name: 'Grace' })
    expect(bound('Hey', '.')).toBe('Hey, Grace.')
  })

  it('supports partial application; later args append after bound ones', () => {
    const bound = myBind(greet, { name: 'Grace' }, 'Hey')
    expect(bound('...')).toBe('Hey, Grace...')

    const join = myBind(
      function (...args) {
        return args.join('-')
      },
      null,
      'a',
      'b',
    )
    expect(join('c', 'd')).toBe('a-b-c-d')
  })

  it('a bound function is reusable and does not accumulate arguments', () => {
    const fn = vi.fn(function (x) {
      return [this.base, x]
    })
    const bound = myBind(fn, { base: 10 })
    expect(bound(1)).toEqual([10, 1])
    expect(bound(2)).toEqual([10, 2])
    expect(bound(3)).toEqual([10, 3])
    expect(fn).toHaveBeenCalledTimes(3)
  })
})

// ---------------------------------------------------------------------------
// Layer 2 — Defined behavior for tricky receivers (coercion / boxing)
// ---------------------------------------------------------------------------
describe('receiver coercion', () => {
  it('null and undefined thisArg become globalThis for all three', () => {
    const self = function () {
      return this
    }
    expect(myCall(self, null)).toBe(globalThis)
    expect(myCall(self, undefined)).toBe(globalThis)
    expect(myApply(self, null, [])).toBe(globalThis)
    expect(myApply(self, undefined, [])).toBe(globalThis)
    expect(myBind(self, null)()).toBe(globalThis)
    expect(myBind(self, undefined)()).toBe(globalThis)
  })

  it('a primitive number thisArg is boxed into a Number wrapper', () => {
    const inspect = function () {
      return {
        type: typeof this,
        isNumber: this instanceof Number,
        value: this.valueOf(),
      }
    }
    expect(myCall(inspect, 42)).toEqual({
      type: 'object',
      isNumber: true,
      value: 42,
    })
  })

  it('a primitive string thisArg is boxed into a String wrapper', () => {
    const inspect = function () {
      return {
        isString: this instanceof String,
        value: this.valueOf(),
        len: this.length,
      }
    }
    expect(myCall(inspect, 'abc')).toEqual({
      isString: true,
      value: 'abc',
      len: 3,
    })
  })

  it('boolean, bigint and symbol primitives are boxed to their wrappers', () => {
    const kind = function () {
      return { type: typeof this, proto: Object.getPrototypeOf(this) }
    }
    expect(myCall(kind, true).type).toBe('object')
    expect(myCall(kind, true).proto).toBe(Boolean.prototype)
    expect(myCall(kind, 10n).proto).toBe(BigInt.prototype)
    const sym = Symbol('s')
    const recover = function () {
      return this.valueOf()
    }
    expect(myCall(recover, sym)).toBe(sym)
  })

  it('an object thisArg is passed through unchanged (same reference)', () => {
    const obj = { name: 'x' }
    const identity = function () {
      return this
    }
    expect(myCall(identity, obj)).toBe(obj)
  })
})

// ---------------------------------------------------------------------------
// Layer 3 — Purity of the receiver (no leftover temp property)
// ---------------------------------------------------------------------------
describe('receiver hygiene', () => {
  it('leaves the receiver byte-identical (string AND symbol own keys)', () => {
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

  it('the temp property is invisible to enumeration inside fn', () => {
    // A senior answer defines the temp key non-enumerable, so the function
    // never sees an extra own key while enumerating its own `this`.
    const obj = { a: 1, b: 2 }
    const keysSeen = myCall(function () {
      return Object.keys(this)
    }, obj)
    expect(keysSeen).toEqual(['a', 'b'])
    // Spread only copies enumerable own props — the temp key must not leak in.
    const spread = myCall(function () {
      return { ...this }
    }, obj)
    expect(spread).toEqual({ a: 1, b: 2 })
    expect(Reflect.ownKeys(spread)).toEqual(['a', 'b'])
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

    expect(() =>
      myApply(
        function () {
          throw new Error('boom')
        },
        obj,
        [],
      ),
    ).toThrow('boom')
    expect(Reflect.ownKeys(obj)).toEqual(before)
  })
})

// ---------------------------------------------------------------------------
// Layer 4 — Determinism (bound function is stateless across invocations)
// ---------------------------------------------------------------------------
describe('determinism', () => {
  it('repeated myCall invocations are deterministic', () => {
    const concat = function (a, b) {
      return `${this.p}:${a}:${b}`
    }
    const call = () => myCall(concat, { p: 'x' }, 1, 2)
    expectDeterministic(call)
  })

  it('myApply does not mutate the argsArray (frozen array-like still spreads)', () => {
    // Normalizing an array-like must read, never write — a frozen source proves it.
    const args = deepFreeze(['Hi', '!'])
    expect(myApply(greet, { name: 'Ada' }, args)).toBe('Hi, Ada!')
    expect(args).toEqual(['Hi', '!'])
  })
})

// ---------------------------------------------------------------------------
// Layer 5 — new-target semantics of bound functions (the senior separator)
// ---------------------------------------------------------------------------
describe('myBind — new / construct semantics', () => {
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

  it('a constructor returning an object still overrides the instance under new', () => {
    const override = { hijacked: true }
    function Weird() {
      this.normal = true
      return override
    }
    const Bound = myBind(Weird, {})
    expect(new Bound()).toBe(override)
  })

  it('new works through a doubly-bound function; partials compose', () => {
    function Vec(x, y, z) {
      this.coords = [x, y, z]
    }
    const Bound = myBind(myBind(Vec, null, 1), null, 2)
    const v = new Bound(3)
    expect(v.coords).toEqual([1, 2, 3])
    expect(v instanceof Vec).toBe(true)
  })

  it('binding an already-bound function: innermost thisArg wins, partials compose L→R', () => {
    function whoAmI(...args) {
      return { id: this.id, args }
    }
    const first = myBind(whoAmI, { id: 'first' }, 1)
    const second = myBind(first, { id: 'second' }, 2)
    expect(second(3)).toEqual({ id: 'first', args: [1, 2, 3] })
  })

  it('new on a bound arrow function throws TypeError (call still works)', () => {
    const bound = myBind(() => 'called', null)
    expect(bound()).toBe('called')
    expect(() => new bound()).toThrow(TypeError)
  })
})

// ---------------------------------------------------------------------------
// Layer 6 — Input validation
// ---------------------------------------------------------------------------
describe('input validation', () => {
  it('all three throw TypeError when fn is not a function', () => {
    expect(() => myCall(null, {})).toThrow(TypeError)
    expect(() => myCall(undefined, {})).toThrow(TypeError)
    expect(() => myApply(42, {}, [])).toThrow(TypeError)
    expect(() => myApply({}, {}, [])).toThrow(TypeError)
    expect(() => myBind('not a function', {})).toThrow(TypeError)
  })
})
