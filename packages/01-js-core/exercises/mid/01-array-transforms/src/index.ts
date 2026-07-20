/**
 * Array transformation helpers. See README.md for the full contract.
 */

/** Sum of `fn(element)` across `arr`. Empty array → 0. */
export function sumBy<T>(arr: T[], fn: (element: T) => number): number {
  if (!arr.length) return 0;
  return arr.reduce((acc, current) => acc + fn(current), 0);
}

/** The element whose `fn(element)` is largest. Ties → first. Empty array → undefined. */
export function maxBy<T>(arr: T[], fn: (element: T) => number): T | undefined {
  if (!arr.length) return undefined;
  let max: T | undefined = arr[0];
  for (const element of arr) {
    const currentValue = fn(element);
    const bestValue = fn(max!);

    const bestIsNaN = Number.isNaN(bestValue);
    const currentIsNaN = Number.isNaN(currentValue);
    if ((bestIsNaN && !currentIsNaN) || currentValue > bestValue) {
      max = element;
    }
  }
  return max;
}

/** Maps each `String(fn(element))` to the number of elements that produced it. */
export function countBy<T>(
  arr: T[],
  fn: (element: T) => unknown,
): Record<string, number> {
  if (!arr.length) return {};
  const grouped = new Map<string, number>();
  arr.forEach((element) => {
    const key = String(fn(element));

    if (grouped.has(key)) {
      grouped.set(key, (grouped.get(key) ?? 0) + 1);
      return;
    }
    grouped.set(key, 1);
  });
  return Object.fromEntries(grouped);
}

/** A new array of `element[key]` for each element. */
export function pluck<T, K extends keyof T>(arr: T[], key: K): T[K][] {
  if (!arr.length) return [];
  return arr.map((element) => element[key]);
}

/** A new, stably sorted array ordered by `element[key]`. Never mutates `arr`. */
export function sortByKey<T>(
  arr: T[],
  key: keyof T,
  dir: 'asc' | 'desc' = 'asc',
): T[] {
  function isUnordered(value: T[keyof T]): boolean {
    return (
      value === undefined || (typeof value === 'number' && Number.isNaN(value))
    );
  }
  return arr.toSorted((a, b) => {
    const av = a[key];
    const bv = b[key];
    let result = 0;

    if (av === bv || (isUnordered(av) && isUnordered(bv))) return 0;
    if (isUnordered(av)) return 1;
    if (isUnordered(bv)) return -1;

    if (av > bv) {
      result = 1;
    } else {
      result = -1;
    }
    if (dir === 'desc') {
      result = -result;
    }
    return result;
  });
}
