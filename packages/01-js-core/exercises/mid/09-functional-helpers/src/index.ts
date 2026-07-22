/**
 * Functional composition helpers. See README.md for the full contract.
 */

/** Compose functions left → right. Empty → identity (returns its single argument). */
export function pipe(
  ...fns: ((...args: any[]) => any)[]
): (...args: any[]) => any {
  if (fns.length === 0) {
    return (...args) => args[0];
  }
  return (...args) => {
    const [first, ...remaining] = fns;
    if (!first) {
      return args[0];
    } else {
      const initialResult = first(...args);

      return remaining.reduce((result, fn) => {
        return fn(result);
      }, initialResult);
    }
  };
}

/** Compose functions right → left. Empty → identity (returns its single argument). */
export function compose(
  ...fns: ((...args: any[]) => any)[]
): (...args: any[]) => any {
  if (fns.length === 0) {
    return (...args) => args[0];
  }
  const lastFunction = fns.pop();
  return (...args) => {
    if (!lastFunction) {
      return args[0];
    } else {
      const initialResult = lastFunction(...args);
      return fns.reduceRight((result, currentFunction) => {
        return currentFunction(result);
      }, initialResult);
    }
  };
}

/** Single-argument memoizer backed by a Map. `fn` runs at most once per distinct key. */
export function memoizeSimple<A, R>(fn: (arg: A) => R): (arg: A) => R {
  const cache = new Map<A, R>();
  return (args: A) => {
    if (cache.has(args)) {
      return cache.get(args)!;
    } else {
      const result = fn(args);
      cache.set(args, result);
      return result;
    }
  };
}

/** Returns a predicate that is the boolean negation of `pred`. */
export function negate(
  pred: (...args: any[]) => any,
): (...args: any[]) => boolean {
  return (...arg) => {
    return !Boolean(pred(...arg));
  };
}

/** Runs `fn(value)` for its side effect and returns `value` unchanged. */
export function tap<T>(fn: (value: T) => void): (value: T) => T {
  return (arg) => {
    fn(arg);
    return arg;
  };
}
