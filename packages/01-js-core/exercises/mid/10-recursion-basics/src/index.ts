/**
 * Recursion basics. See README.md for the full contract.
 */

/**
 * Factorial of a non-negative integer. factorial(0) === 1.
 * A negative OR non-integer n throws a RangeError.
 */
export function factorial(n: number): number {
  if (n === 0) return 1;
  if (n < 0) {
    throw new RangeError('n must be non-negative');
  }
  return n * factorial(n - 1);
}

/**
 * The n-th Fibonacci number (fib(0) === 0, fib(1) === 1). Must run in linear time
 * (memoize or iterate). A negative OR non-integer n throws a RangeError.
 */
export function fib(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('n must be a non-negative integer');
  }
  const cache = new Map<number, number>();
  cache.set(0, 0);
  cache.set(1, 1);
  function calculate(n: number): number {
    if (cache.has(n)) {
      return cache.get(n)!;
    } else {
      const result = calculate(n - 1) + calculate(n - 2);
      cache.set(n, result);
      return result;
    }
  }
  return calculate(n);
}

/**
 * Sum of every FINITE number in an arbitrarily nested array. Recurses into arrays only;
 * NaN, ±Infinity, strings, and all non-numbers are ignored (no coercion). Pure.
 */
export function deepSum(nested: unknown[]): number {
  return nested.reduce((result: number, current: unknown) => {
    if (Array.isArray(current)) {
      return result + deepSum(current);
    } else {
      if (typeof current !== 'number' || !Number.isFinite(current)) {
        return result;
      }
      return result + current;
    }
  }, 0);
}

/**
 * Flat array of every node in pre-order (node, then each child's subtree, left to right).
 * Children live under node[childrenKey]; missing/empty means leaf. Do not mutate the tree.
 */
export function flattenTree(
  node: Record<string, any>,
  childrenKey: string = 'children',
): Record<string, any>[] {
  const result: Record<string, any>[] = [];
  const activePath = new Set<Record<string, any>>();

  function flatTree(node: Record<string, any>): void {
    if (activePath.has(node)) {
      throw new TypeError('flattenTree: input contains a circular reference');
    }
    result.push(node);
    if (!Object.hasOwn(node, childrenKey)) {
      return;
    }
    const children = node[childrenKey];
    if (children == null) {
      return;
    }
    if (!Array.isArray(children)) {
      throw new TypeError('malformed children');
    }

    try {
      activePath.add(node);

      for (const child of children) {
        flatTree(child);
      }
    } finally {
      activePath.delete(node);
    }
  }
  flatTree(node);
  return result;
}

/**
 * base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1.
 * A negative OR non-integer exp throws a RangeError.
 */
export function power(base: number, exp: number): number {
  if (exp < 0 || !Number.isInteger(exp)) {
    throw new RangeError('Exponent must be non-negative');
  }
  if (exp === 0) return 1;
  if (exp % 2 === 0) {
    const half = power(base, exp / 2);
    return half * half;
  } else {
    const half = power(base, (exp - 1) / 2);
    return base * half * half;
  }
}
