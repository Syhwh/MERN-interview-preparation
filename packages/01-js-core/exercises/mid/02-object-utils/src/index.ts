/**
 * Object utility helpers. See README.md for the full contract.
 */

/** A new object with only the own entries whose key is in `keys`. Missing keys skipped. */
export function pick<T extends Record<string, unknown>>(
  obj: T,
  keys: string[],
): Partial<T> {
  const savedKeys: Array<[string, unknown]> = [];
  keys.forEach((key) => {
    if (Object.prototype.propertyIsEnumerable.call(obj, key)) {
      savedKeys.push([key, obj[key]]);
    }
  });
  return Object.fromEntries(savedKeys) as Partial<T>;
}

/** A new object with every own entry except those whose key is in `keys`. */
export function omit<T extends Record<string, unknown>>(
  obj: T,
  keys: string[],
): Partial<T> {
  const omitKeys: Set<string> = new Set(keys);
  const savedKeys: Array<[string, unknown]> = [];
  Object.keys(obj).forEach((key) => {
    if (!omitKeys.has(key)) {
      savedKeys.push([key, obj[key]]);
    }
  });
  return Object.fromEntries(savedKeys) as Partial<T>;
}

/** A new object combining all inputs left-to-right; later wins. Nullish args ignored. */
export function shallowMerge(
  ...objs: (Record<string, unknown> | null | undefined)[]
): Record<string, unknown> {
  const newKeys = new Map<string, unknown>();
  objs.forEach((element) => {
    if (element == null) return;
    const keys = Object.keys(element);
    for (const key of keys) {
      newKeys.set(key, element[key]);
    }
  });
  return Object.fromEntries(newKeys);
}

/** Reads a dotted `path`. Any missing or nullish segment → `fallback`. */
export function getPath(
  obj: unknown,
  path: string,
  fallback?: unknown,
): unknown {
  let current = obj;
  if (path === '') return fallback;
  const arrPath = path.split('.');

  for (const element of arrPath) {
    const container = current as Record<string, unknown>;

    if (current == null) return fallback;
    if (!Object.hasOwn(container, element)) return fallback;

    current = container[element];
  }

  return current === undefined ? fallback : current;
}

/** A new object with the same keys, each value replaced by `fn(value, key)`. */
export function mapValues<T extends Record<string, unknown>>(
  obj: T,
  fn: (value: T[keyof T], key: string) => unknown,
): Record<string, unknown> {
  const newObject: Array<[string, unknown]> = Object.entries(obj).map(
    (element) => {
      const [key, value] = element;
      return [key, fn(value as T[keyof T], key)];
    },
  );
  return Object.fromEntries(newObject);
}
