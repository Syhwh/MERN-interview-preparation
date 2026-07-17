import { describe, expect, it } from 'vitest'
import { createExtend, instantiate, myInstanceOf } from '../src/index.js'

describe('new-and-prototypes — normal cases', () => {
  it('instantiate builds an instance with own properties and prototype linkage', () => {
    function Pair(a, b) {
      this.a = a
      this.b = b
    }
    const p = instantiate(Pair, 1, 2)
    expect(p.a).toBe(1)
    expect(p.b).toBe(2)
    expect(Object.getPrototypeOf(p)).toBe(Pair.prototype)
  })

  it('instances created via instantiate see prototype methods', () => {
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

  it('myInstanceOf matches direct instances and rejects unrelated constructors', () => {
    function Animal() {}
    function Vehicle() {}
    const a = new Animal()
    expect(myInstanceOf(a, Animal)).toBe(true)
    expect(myInstanceOf(a, Vehicle)).toBe(false)
    expect(myInstanceOf(a, Object)).toBe(true)
  })

  it('myInstanceOf walks the full inheritance chain', () => {
    class Base {}
    class Middle extends Base {}
    class Leaf extends Middle {}
    const leaf = new Leaf()
    expect(myInstanceOf(leaf, Leaf)).toBe(true)
    expect(myInstanceOf(leaf, Middle)).toBe(true)
    expect(myInstanceOf(leaf, Base)).toBe(true)
    expect(myInstanceOf(new Base(), Leaf)).toBe(false)
  })

  it('createExtend wires the classic pre-class inheritance pattern', () => {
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
    expect(rex.name).toBe('Rex') // Parent constructor ran via Animal.call
    expect(rex.breed).toBe('lab')
    expect(rex.describe()).toBe('I am Rex') // inherited through the chain
    expect(rex.bark()).toBe('Rex says woof')
    expect(rex instanceof Dog).toBe(true)
    expect(rex instanceof Animal).toBe(true)
    expect(Dog.isAnimal(rex)).toBe(true) // static was copied
  })

  it('extend returns Child, so wiring is chainable', () => {
    function Parent() {}
    function Child() {}
    const extend = createExtend(Parent)
    expect(extend(Child)).toBe(Child)
  })
})

describe('new-and-prototypes — edge cases', () => {
  it('a constructor returning an object overrides the instance', () => {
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

  it('a constructor returning a primitive is ignored', () => {
    function Stubborn(v) {
      this.v = v
      return 42
    }
    const result = instantiate(Stubborn, 'kept')
    expect(result.v).toBe('kept')
    expect(Object.getPrototypeOf(result)).toBe(Stubborn.prototype)

    function StringReturn() {
      this.ok = true
      return 'ignored'
    }
    expect(instantiate(StringReturn).ok).toBe(true)
  })

  it('instantiate constructs class constructors (which throw on plain calls)', () => {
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

  it('all three throw TypeError for non-function input', () => {
    expect(() => instantiate(null)).toThrow(TypeError)
    expect(() => instantiate({})).toThrow(TypeError)
    expect(() => myInstanceOf({}, 'not callable')).toThrow(TypeError)
    expect(() => createExtend(null)).toThrow(TypeError)
    expect(() => createExtend(function () {})(null)).toThrow(TypeError)
  })

  it('myInstanceOf handles Object.create(null) values without crashing', () => {
    const orphan = Object.create(null)
    expect(myInstanceOf(orphan, Object)).toBe(false)
  })

  it('myInstanceOf: primitives are false, boxed wrappers resolve via the chain', () => {
    expect(myInstanceOf(5, Number)).toBe(false)
    expect(myInstanceOf('x', String)).toBe(false)
    expect(myInstanceOf(true, Boolean)).toBe(false)
    expect(myInstanceOf(null, Object)).toBe(false)
    expect(myInstanceOf(undefined, Object)).toBe(false)

    expect(myInstanceOf(new Number(5), Number)).toBe(true)
    expect(myInstanceOf(new Number(5), Object)).toBe(true)
    expect(myInstanceOf(new String('x'), String)).toBe(true)
  })

  it('myInstanceOf throws TypeError when Ctor has no object prototype (arrow fn)', () => {
    const arrow = () => {}
    expect(() => myInstanceOf({}, arrow)).toThrow(TypeError)
  })

  it('myInstanceOf ignores Symbol.hasInstance (OrdinaryHasInstance only)', () => {
    class Everything {
      static [Symbol.hasInstance]() {
        return true
      }
    }
    const plain = {}
    expect(plain instanceof Everything).toBe(true) // the operator is fooled
    expect(myInstanceOf(plain, Everything)).toBe(false) // the chain walk is not
  })

  it('extend never invokes Parent and never mutates Parent.prototype', () => {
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
    expect(Parent.prototype.own).toBeUndefined()
    expect(new Child().shared()).toBe('shared')
  })

  it('extend sets a correct, non-enumerable constructor property', () => {
    function Parent() {}
    function Child() {}
    createExtend(Parent)(Child)

    const instance = new Child()
    expect(instance.constructor).toBe(Child)
    const desc = Object.getOwnPropertyDescriptor(Child.prototype, 'constructor')
    expect(desc.enumerable).toBe(false)
    expect(Object.keys(Child.prototype)).not.toContain('constructor')
  })

  it('extend copies statics without overwriting ones Child already has', () => {
    function Parent() {}
    Parent.kind = 'parent'
    Parent.create = () => 'from parent'
    function Child() {}
    Child.create = () => 'from child'
    createExtend(Parent)(Child)

    expect(Child.kind).toBe('parent')
    expect(Child.create()).toBe('from child')
    expect(Child.name).toBe('Child') // function plumbing keys are not copied
  })

  it('grandchild chains resolve methods and instanceof at every level', () => {
    function A() {}
    A.prototype.a = function () {
      return 'a'
    }
    function B() {
      A.call(this)
    }
    createExtend(A)(B)
    B.prototype.b = function () {
      return 'b'
    }
    function C() {
      B.call(this)
    }
    createExtend(B)(C)
    C.prototype.c = function () {
      return 'c'
    }

    const c = instantiate(C)
    expect([c.a(), c.b(), c.c()]).toEqual(['a', 'b', 'c'])
    expect(myInstanceOf(c, C)).toBe(true)
    expect(myInstanceOf(c, B)).toBe(true)
    expect(myInstanceOf(c, A)).toBe(true)
    expect(c.constructor).toBe(C)
    expect(myInstanceOf(instantiate(B), C)).toBe(false)
  })
})
