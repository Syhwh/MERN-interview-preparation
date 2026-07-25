/**
 * Currying and partial application. See README.md for the full contract.
 */

/**
 * Returns a curried version of `fn`. Arity is taken from `fn.length`. Arguments are
 * collected across calls until at least `arity` are gathered, then `fn` is invoked.
 */
export function curry<F extends (...args: any[]) => any>(
  fn: F,
): (...args: any[]) => any {
  if (fn.length === 0) {
    return fn();
  }
  const makeCollector = (...previous: any[]) => {
    if (previous.length >= fn.length) {
      return fn(...previous);
    }
    return (...next: any[]) => {
      const allArguments = [...previous, ...next];
      if (allArguments.length >= fn.length) {
        return fn(...allArguments);
      }
      return makeCollector(...allArguments);
    };
  };
  return makeCollector;
}

/**
 * Returns a function that calls `fn` with `preset` args bound to the front, followed by
 * the later-supplied arguments.
 */
export function partial<F extends (...args: any[]) => any>(
  fn: F,
  ...preset: any[]
): (...args: any[]) => ReturnType<F> {
  return function (...args) {
    return fn(...preset, ...args);
  };
}

/**
 * Returns a function that calls `fn` with the later-supplied arguments first, followed
 * by the `preset` args at the end.
 */
export function partialRight<F extends (...args: any[]) => any>(
  fn: F,
  ...preset: any[]
): (...args: any[]) => ReturnType<F> {
  return function (...args) {
    return fn(...args, ...preset);
  };
}
