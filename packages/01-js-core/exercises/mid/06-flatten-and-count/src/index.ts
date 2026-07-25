/**
 * Flatten and count helpers. See README.md for the full contract.
 */

/** A new array flattened by exactly one level. Non-array elements kept as-is. */
export function flattenOnce(arr: unknown[]): unknown[] {
  const flattenedArray: unknown[] = [];
  arr.forEach((element) => {
    if (Array.isArray(element)) {
      element.forEach((child) => {
        flattenedArray.push(child);
      });
    } else {
      flattenedArray.push(element);
    }
  });
  return flattenedArray;
}

/** A new array with all nesting removed, to arbitrary depth, via recursion. */
export function deepFlatten(arr: unknown[]): unknown[] {
  const flattenedArray: unknown[] = [];
  const activePath = new Set<unknown[]>();

  function flatten(arr: unknown[]) {
    if (activePath.has(arr)) {
      throw new TypeError('deepFlatten: input contains a circular reference');
    }
    activePath.add(arr);
    arr.forEach((element) => {
      if (Array.isArray(element)) {
        flatten(element);
      } else {
        flattenedArray.push(element);
      }
    });
    activePath.delete(arr);
  }
  flatten(arr);
  return flattenedArray;
}

/** A Map from each distinct value to its occurrence count, using SameValueZero equality. */
export function countOccurrences<T>(arr: T[]): Map<T, number> {
  const values = new Map<T, number>();
  for (const element of arr) {
    const key = values.get(element);
    if (key) {
      values.set(element, key + 1);
    } else {
      values.set(element, 1);
    }
  }
  return values;
}

/**
 * The sum of every real number found in an arbitrarily nested array. Non-numbers and
 * NaN are ignored.
 */
// export function sumNested(arr: unknown[]): number {
//   let total = 0

//   function traverse(arr: unknown[]) {
//     for (const element of arr) {
//       if (Array.isArray(element)) {
//         traverse(element)
//       } else {
//         if (!Number.isNaN(element)) {
//           total = total + element
//         }
//       }
//     }
//   }
//   traverse(arr)
//   return total

// }
export function sumNested(arr: unknown[]): number {
  const activePath = new Set<unknown[]>();
  function nested(arr: unknown[]): number {
    if (activePath.has(arr)) {
      throw new TypeError('input contains a circular reference');
    }
    activePath.add(arr);
    const result = arr.reduce<number>((sum: number, element: unknown) => {
      if (Array.isArray(element)) {
        return sum + nested(element);
      } else if (typeof element === 'number' && !Number.isNaN(element)) {
        return sum + element;
      }
      return sum;
    }, 0);
    activePath.delete(arr);
    return result;
  }
  return nested(arr);
}
