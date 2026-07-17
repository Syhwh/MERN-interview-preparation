// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Reproduce `new Ctor(...args)`: correct prototype linkage, constructor
 * return-value semantics (object overrides, primitive ignored), and support
 * for `class` constructors.
 *
 * See README.md for the full contract.
 *
 * @param {Function} Ctor - Constructor function or class.
 * @param {...unknown} args - Arguments for the constructor.
 * @returns {object} The constructed instance (or the object the constructor returned).
 * @throws {TypeError} If `Ctor` is not a function.
 */
export function instantiate(Ctor, ...args) {
  throw new Error('Not implemented')
}

/**
 * Reproduce `value instanceof Ctor` by walking the prototype chain manually —
 * without the `instanceof` operator and without consulting `Symbol.hasInstance`.
 *
 * @param {unknown} value - Left-hand side; primitives always yield false.
 * @param {Function} Ctor - Right-hand side; must be callable with an object `.prototype`.
 * @returns {boolean} Whether `Ctor.prototype` appears in `value`'s prototype chain.
 * @throws {TypeError} If `Ctor` is not callable or `Ctor.prototype` is not an object.
 */
export function myInstanceOf(value, Ctor) {
  throw new Error('Not implemented')
}

/**
 * Build a pre-class inheritance helper for `Parent`.
 *
 * The returned `extend(Child)` wires `Child.prototype` to inherit from
 * `Parent.prototype` (without invoking `Parent`), restores a non-enumerable
 * `constructor`, copies Parent's own statics onto `Child`, and returns `Child`.
 * Callers invoke `Parent.call(this, ...)` inside `Child` themselves.
 *
 * @param {Function} Parent - The base constructor.
 * @returns {<C extends Function>(Child: C) => C} The `extend` helper.
 * @throws {TypeError} If `Parent` (or later `Child`) is not a function.
 */
export function createExtend(Parent) {
  throw new Error('Not implemented')
}
