export function bindAround<F extends (...args: any[]) => any>(
  fn: F,
  left: readonly any[],
  right: readonly any[],
): (this: ThisParameterType<F>, ...later: any[]) => ReturnType<F> {
  return function (...lastArguments) {
    return fn.apply(this, [...left, ...lastArguments, ...right]);
  };
}

export function curryN<F extends (...args: any[]) => any>(
  requiredCount: number,
  fn: F,
): any {
  if (!Number.isInteger(requiredCount) || requiredCount < 0) {
    throw new RangeError('Value must be an integer and >= 0');
  }
  if (requiredCount === 0) return fn();

  function collector(...previous: any[]) {
    if (previous.length >= requiredCount) {
      return fn( ...previous);
    }
    return function (...next: any[]) {
      const allArgs = [...previous, ...next];
      if (allArgs.length >= requiredCount) {
        return fn( ...allArgs);
      }
      return collector(...allArgs);
    };
  }
  return collector;
}
