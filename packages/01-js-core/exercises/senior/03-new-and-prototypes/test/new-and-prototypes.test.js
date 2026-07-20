import { describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { createExtend, instantiate, myInstanceOf } from '../src/index.js'

// ---------------------------------------------------------------------------
// instantiate — the `new` operator as a function
// ---------------------------------------------------------------------------
describe('instantiate — correctness', () => {
  it('builds an instance with own properties and prototype linkage', () => {
    function Pair(a, b) {
      this.a = a
      this.b = b
    }
    const p = instantiate(Pair, 1, 2)
    expect(p.a).toBe(1)
    expect(p.b).toBe(2)
    expect(Object.getPrototypeOf(p)).toBe(Pair.prototype)
  })

  it('forwards several distinct argument lists', () => {
    function Sum(...xs) {
      this.total = xs.reduce((a, b) => a + b, 0)
    }
    expect(instantiate(Sum, 1, 2, 3).total).toBe(6)
    expect(instantiate(Sum, 10).total).toBe(10)
    expect(instantiate(Sum).total).toBe(0)
  })

  it('instances see prototype methods and mutate their own state', () => {
    function Counter(start) {
      this.count = start
    }
    Counter.prototype.next = function () {
      return ++this.count
    }
    const c = instantiate(Counter, 10)
    expect(c.next()).toBe(11)
    expect(c.next()).toBe(12)
  })

  it('constructs class constructors (which throw on plain [[Call]])', () => {
    class Point {
      constructor(x, y) {
        this.x = x
        this.y = y
      }
      sum() {
        return this.x + this.y
      }
    }
    expect(() => Point(1, 2)).toThrow(TypeError) // sanity: [[Call]] is forbidden
    const p = instantiate(Point, 1, 2)
    expect(p.sum()).toBe(3)
    expect(p instanceof Point).toBe(true)
  })
})

describe('instantiate — constructor return-value semantics', () => {
  it('an object return overrides the fresh instance', () => {
    const hijack = { hijacked: true }
    function Weird() {
      this.normal = true
      return hijack
    }
    const result = instantiate(Weird)
    expect(result).toBe(hijack)
    expect(result.normal).toBeUndefined()
    expect(Object.getPrototypeOf(result)).not.toBe(Weird.prototype)
  })

  it('every non-object return value is ignored, the instance wins', () => {
    function make(returnValue) {
      return function Ctor(v) {
        this.v = v
        return returnValue
      }
    }
    for (const primitive of [42, 'str', true, null, undefined, 10n, Symbol('s')]) {
      const inst = instantiate(make(primitive), 'kept')
      expect(inst.v).toBe('kept')
      expect(inst).not.toBe(primitive)
    }
  })

  it('a returned function (callable object) also overrides the instance', () => {
    const returned = () => 'i win'
    function Real() {
      this.discarded = true
      return returned
    }
    expect(instantiate(Real)).toBe(returned)
  })
})

// ---------------------------------------------------------------------------
// myInstanceOf — OrdinaryHasInstance by hand
// ---------------------------------------------------------------------------
describe('myInstanceOf — correctness', () => {
  it('matches direct instances and rejects unrelated constructors', () => {
    function Animal() {}
    function Vehicle() {}
    const a = new Animal()
    expect(myInstanceOf(a, Animal)).toBe(true)
    expect(myInstanceOf(a, Vehicle)).toBe(false)
    expect(myInstanceOf(a, Object)).toBe(true)
  })

  it('walks the full inheritance chain at every level', () => {
    class Base {}
    class Middle extends Base {}
    class Leaf extends Middle {}
    const leaf = new Leaf()
    expect(myInstanceOf(leaf, Leaf)).toBe(true)
    expect(myInstanceOf(leaf, Middle)).toBe(true)
    expect(myInstanceOf(leaf, Base)).toBe(true)
    expect(myInstanceOf(leaf, Object)).toBe(true)
    expect(myInstanceOf(new Base(), Leaf)).toBe(false)
    expect(myInstanceOf(new Middle(), Leaf)).toBe(false)
  })

  it('agrees with the native operator across a matrix of cases', () => {
    class A {}
    class B extends A {}
    const cases = [
      [new B(), A],
      [new B(), B],
      [new A(), B],
      [[], Array],
      [[], Object],
      [{}, Array],
      [() => {}, Function],
      [() => {}, Object],
    ]
    for (const [value, Ctor] of cases) {
      expect(myInstanceOf(value, Ctor)).toBe(value instanceof Ctor)
    }
  })
})

describe('myInstanceOf — tricky left/right-hand sides', () => {
  it('primitives are false; boxed wrappers resolve via their real chain', () => {
    expect(myInstanceOf(5, Number)).toBe(false)
    expect(myInstanceOf('x', String)).toBe(false)
    expect(myInstanceOf(true, Boolean)).toBe(false)
    expect(myInstanceOf(10n, BigInt)).toBe(false)
    expect(myInstanceOf(Symbol('s'), Symbol)).toBe(false)
    expect(myInstanceOf(null, Object)).toBe(false)
    expect(myInstanceOf(undefined, Object)).toBe(false)

    // eslint-disable-next-line no-new-wrappers
    expect(myInstanceOf(new Number(5), Number)).toBe(true)
    // eslint-disable-next-line no-new-wrappers
    expect(myInstanceOf(new Number(5), Object)).toBe(true)
    // eslint-disable-next-line no-new-wrappers
    expect(myInstanceOf(new String('x'), String)).toBe(true)
  })

  it('handles Object.create(null) values (no chain) without crashing', () => {
    const orphan = Object.create(null)
    expect(myInstanceOf(orphan, Object)).toBe(false)
    const child = Object.create(orphan)
    expect(myInstanceOf(child, Object)).toBe(false)
  })

  it('ignores Symbol.hasInstance — OrdinaryHasInstance only (documented divergence)', () => {
    class Everything {
      static [Symbol.hasInstance]() {
        return true
      }
    }
    const plain = {}
    expect(plain instanceof Everything).toBe(true) // the operator is fooled
    expect(myInstanceOf(plain, Everything)).toBe(false) // the chain walk is not

    class NeverMatch {
      static [Symbol.hasInstance]() {
        return false
      }
    }
    const real = new NeverMatch()
    expect(real instanceof NeverMatch).toBe(false) // operator lies the other way
    expect(myInstanceOf(real, NeverMatch)).toBe(true) // chain walk sees the truth
  })
})

// ---------------------------------------------------------------------------
// createExtend — pre-class inheritance wiring
// ---------------------------------------------------------------------------
describe('createExtend — correctness', () => {
  it('wires the classic pre-class inheritance pattern end to end', () => {
    function Animal(name) {
      this.name = name
    }
    Animal.prototype.describe = function () {
      return `I am ${this.name}`
    }
    Animal.isAnimal = function (x) {
      return myInstanceOf(x, Animal)
    }

    function Dog(name, breed) {
      Animal.call(this, name)
      this.breed = breed
    }
    createExtend(Animal)(Dog)
    Dog.prototype.bark = function () {
      return `${this.name} says woof`
    }

    const rex = new Dog('Rex', 'lab')
    expect(rex.name).toBe('Rex')
    expect(rex.breed).toBe('lab')
    expect(rex.describe()).toBe('I am Rex')
    expect(rex.bark()).toBe('Rex says woof')
    expect(rex instanceof Dog).toBe(true)
    expect(rex instanceof Animal).toBe(true)
    expect(Dog.isAnimal(rex)).toBe(true) // static was copied
  })

  it('returns Child, so wiring is chainable', () => {
    function Parent() {}
    function Child() {}
    expect(createExtend(Parent)(Child)).toBe(Child)
  })
})

describe('createExtend — prototype hygiene', () => {
  it('never invokes Parent and never mutates Parent.prototype', () => {
    let parentCalls = 0
    function Parent() {
      parentCalls++
    }
    Parent.prototype.shared = function () {
      return 'shared'
    }
    function Child() {}
    createExtend(Parent)(Child)
    expect(parentCalls).toBe(0) // wiring must not run constructor logic

    Child.prototype.own = function () {
      return 'own'
    }
    expect(Parent.prototype.own).toBeUndefined() // child methods don't leak up
    expect(new Child().shared()).toBe('shared')
  })

  it('sets a correct, non-enumerable constructor property', () => {
    function Parent() {}
    function Child() {}
    createExtend(Parent)(Child)

    const instance = new Child()
    expect(instance.constructor).toBe(Child)
    const desc = Object.getOwnPropertyDescriptor(Child.prototype, 'constructor')
    expect(desc.enumerable).toBe(false)
    expect(Object.keys(Child.prototype)).not.toContain('constructor')
  })

  it('copies statics without overwriting ones Child already has, skipping plumbing', () => {
    function Parent() {}
    Parent.kind = 'parent'
    Parent.create = () => 'from parent'
    Object.defineProperty(Parent, 'computed', {
      get() {
        return 'via-getter'
      },
      enumerable: true,
      configurable: true,
    })
    function Child() {}
    Child.create = () => 'from child'
    createExtend(Parent)(Child)

    expect(Child.kind).toBe('parent')
    expect(Child.create()).toBe('from child') // child's own static wins
    expect(Child.computed).toBe('via-getter') // getter copied by descriptor, not flattened
    expect(Child.name).toBe('Child') // function plumbing keys are never copied
    expect(Child.length).toBe(0)
  })

  it('grandchild chains resolve methods and instanceof at every level', () => {
    function A() {}
    A.prototype.a = () => 'a'
    function B() {
      A.call(this)
    }
    createExtend(A)(B)
    B.prototype.b = () => 'b'
    function C() {
      B.call(this)
    }
    createExtend(B)(C)
    C.prototype.c = () => 'c'

    const c = instantiate(C)
    expect([c.a(), c.b(), c.c()]).toEqual(['a', 'b', 'c'])
    expect(myInstanceOf(c, C)).toBe(true)
    expect(myInstanceOf(c, B)).toBe(true)
    expect(myInstanceOf(c, A)).toBe(true)
    expect(c.constructor).toBe(C)
    expect(myInstanceOf(instantiate(B), C)).toBe(false)
  })

  it('a static defined as a frozen shared object is copied by reference, source intact', () => {
    // The static-copy loop reads descriptors; it must not mutate Parent's statics.
    function Parent() {}
    Parent.config = deepFreeze({ region: 'us', nested: { retries: 3 } })
    const before = Parent.config
    function Child() {}
    createExtend(Parent)(Child)
    expect(Child.config).toBe(before) // static values are shared by reference
    expect(Parent.config).toBe(before)
    expect(Parent.config.nested.retries).toBe(3)
  })
})

// ---------------------------------------------------------------------------
// Input validation — the whole trio
// ---------------------------------------------------------------------------
describe('input validation', () => {
  it('instantiate throws TypeError for non-function Ctor', () => {
    expect(() => instantiate(null)).toThrow(TypeError)
    expect(() => instantiate({})).toThrow(TypeError)
    expect(() => instantiate(42)).toThrow(TypeError)
  })

  it('myInstanceOf throws TypeError when Ctor is not callable', () => {
    expect(() => myInstanceOf({}, 'not callable')).toThrow(TypeError)
    expect(() => myInstanceOf({}, null)).toThrow(TypeError)
    expect(() => myInstanceOf({}, {})).toThrow(TypeError)
  })

  it('myInstanceOf throws TypeError when Ctor has no object prototype (arrow fn)', () => {
    const arrow = () => {}
    expect(() => myInstanceOf({}, arrow)).toThrow(TypeError)
  })

  it('createExtend throws TypeError for a non-function Parent or Child', () => {
    expect(() => createExtend(null)).toThrow(TypeError)
    expect(() => createExtend(function () {})(null)).toThrow(TypeError)
    expect(() => createExtend(function () {})({})).toThrow(TypeError)
  })
})

// ---------------------------------------------------------------------------
// Determinism — extend and instantiate are repeatable
// ---------------------------------------------------------------------------
describe('determinism', () => {
  it('re-instantiating the same constructor yields structurally-equal instances', () => {
    function Pair(a, b) {
      this.a = a
      this.b = b
    }
    const first = instantiate(Pair, 1, 2)
    const second = instantiate(Pair, 1, 2)
    expect(second).toEqual(first)
    expect(second).not.toBe(first)
    expect(Object.getPrototypeOf(second)).toBe(Object.getPrototypeOf(first))
  })

  it('does not [[Call]] the constructor path when instantiating (uses construct)', () => {
    const spy = vi.fn()
    class Tracked {
      constructor() {
        spy(new.target)
      }
    }
    instantiate(Tracked)
    // new.target is defined under construction — never undefined (a plain call).
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0]).toBe(Tracked)
  })
})
