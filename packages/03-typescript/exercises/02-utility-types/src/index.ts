/**
 * Recursive Partial. Rules: objects → properties optional, recursed; arrays →
 * `Array<DeepPartial<E>>`; tuples preserved element-wise; functions, Date,
 * Map/Set untouched; primitives pass through. See README.md.
 */
export type DeepPartial<T> = never // TODO: implement

/**
 * Recursive Readonly. Objects property-wise, arrays → `readonly E[]`, tuples →
 * `readonly [...]`; functions, Date, Map/Set untouched.
 */
export type DeepReadonly<T> = never // TODO: implement

/** Strips `readonly` from all properties — shallow; optionality preserved. */
export type Mutable<T> = never // TODO: implement

/** At least one of the keys in K must be present; the rest of T is intact. */
export type RequireAtLeastOne<T, K extends keyof T = keyof T> = never // TODO: implement

/** Union of property names declared with `?` (by modifier, not value type). */
export type OptionalKeys<T> = never // TODO: implement

/** Union of property names declared without `?`. */
export type RequiredKeys<T> = never // TODO: implement

/**
 * `T` when `T` is assignable to `Shape` with no keys beyond `keyof Shape`;
 * otherwise `never`.
 */
export type Exact<T, Shape> = never // TODO: implement

/**
 * Identity function that only accepts values fitting `Shape` exactly —
 * excess properties are rejected at compile time via `Exact`.
 */
export function exact<Shape>(): <T extends Shape>(value: T & Exact<T, Shape>) => Shape {
  throw new Error('Not implemented')
}
