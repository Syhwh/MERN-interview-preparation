function assertFunction(value, what) {
  if (typeof value !== 'function') {
    throw new TypeError(`${what} is not a function`)
  }
}

export function instantiate(Ctor, ...args) {
  assertFunction(Ctor, 'instantiate: Ctor')
  // The manual algorithm — Object.create(Ctor.prototype), invoke with the
  // instance as `this`, return object-or-instance — only works for functions
  // that allow [[Call]]. Class constructors throw when called, so the only
  // spec-correct implementation is [[Construct]] itself: Reflect.construct.
  // It also implements return-value semantics (object overrides, primitive
  // ignored) natively. See SOLUTION.md for the whiteboard version.
  return Reflect.construct(Ctor, args)
}

export function myInstanceOf(value, Ctor) {
  // Validate the right-hand side first, exactly like the operator does —
  // `5 instanceof {}` throws, it does not return false.
  assertFunction(Ctor, 'myInstanceOf: Ctor')
  const proto = Ctor.prototype
  if (proto === null || (typeof proto !== 'object' && typeof proto !== 'function')) {
    throw new TypeError('myInstanceOf: Ctor.prototype is not an object')
  }

  // Primitives are never instances — no auto-boxing on the left-hand side.
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    return false
  }

  // Prototype chains cannot cycle (the engine forbids it), so a plain walk
  // terminates. Object.create(null) values yield null on the first step.
  let current = Object.getPrototypeOf(value)
  while (current !== null) {
    if (current === proto) return true
    current = Object.getPrototypeOf(current)
  }
  return false
}

/** Function plumbing that must never be copied as a "static". */
const SKIPPED_STATICS = new Set(['prototype', 'name', 'length'])

export function createExtend(Parent) {
  assertFunction(Parent, 'createExtend: Parent')

  return function extend(Child) {
    assertFunction(Child, 'extend: Child')

    // Object.create — NOT `new Parent()` — so no constructor logic runs at
    // wiring time and no instance state leaks into the shared prototype.
    // `constructor` is restored as a descriptor: non-enumerable, like the
    // language itself defines it.
    Child.prototype = Object.create(Parent.prototype, {
      constructor: { value: Child, writable: true, configurable: true },
    })

    // Copy statics by descriptor so getters/setters survive intact. Child's
    // own statics win — extending must not clobber deliberate overrides.
    for (const key of Reflect.ownKeys(Parent)) {
      if (SKIPPED_STATICS.has(key)) continue
      if (Object.hasOwn(Child, key)) continue
      Object.defineProperty(Child, key, Object.getOwnPropertyDescriptor(Parent, key))
    }

    return Child
  }
}
