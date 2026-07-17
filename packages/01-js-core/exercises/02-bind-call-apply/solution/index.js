function assertFunction(fn, caller) {
  if (typeof fn !== 'function') {
    throw new TypeError(`${caller}: target is not a function`)
  }
}

/**
 * Turns a thisArg into a valid receiver: null/undefined → globalThis,
 * primitives → their object wrapper (sloppy-mode boxing), objects unchanged.
 * `Object()` performs exactly this coercion.
 */
function toReceiver(thisArg) {
  if (thisArg === null || thisArg === undefined) return globalThis
  return Object(thisArg)
}

export function myCall(fn, thisArg, ...args) {
  assertFunction(fn, 'myCall')
  const receiver = toReceiver(thisArg)

  // A fresh Symbol per invocation cannot collide with any existing key.
  // Non-enumerable so the function can't observe it while enumerating `this`;
  // configurable so it can be deleted afterwards.
  const key = Symbol('myCall temp')
  Object.defineProperty(receiver, key, {
    value: fn,
    configurable: true,
    enumerable: false,
    writable: false,
  })
  try {
    // The whole trick: `this` is the receiver of a method call.
    return receiver[key](...args)
  } finally {
    // finally, not after-return: the receiver must be clean even if fn throws.
    delete receiver[key]
  }
}

export function myApply(fn, thisArg, argsArray) {
  assertFunction(fn, 'myApply')
  if (argsArray === null || argsArray === undefined) return myCall(fn, thisArg)
  if (typeof argsArray !== 'object' && typeof argsArray !== 'function') {
    throw new TypeError('myApply: argsArray must be an array-like object')
  }
  // Array.from normalizes array-likes ({ length, 0, 1, ... }) and iterables.
  return myCall(fn, thisArg, ...Array.from(argsArray))
}

export function myBind(fn, thisArg, ...partial) {
  assertFunction(fn, 'myBind')

  return function bound(...later) {
    const args = [...partial, ...later]
    if (new.target) {
      // `new bound(...)`: the bound thisArg is ignored and the ORIGINAL fn is
      // constructed. Reflect.construct — not Object.create + invoke — because
      // class constructors throw on [[Call]]; it also gives us native
      // semantics for free: arrow functions throw TypeError, constructors
      // returning an object override the instance, and the result's prototype
      // is fn.prototype (so `instanceof fn` holds).
      return Reflect.construct(fn, args)
    }
    return myCall(fn, thisArg, ...args)
  }
}
