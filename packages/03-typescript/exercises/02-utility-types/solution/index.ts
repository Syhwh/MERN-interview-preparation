/** Matches every callable soundly: params contravariant, return covariant. */
type AnyFunction = (...args: never[]) => unknown

/** Value types with no interesting structure to recurse into. */
type Primitive = string | number | bigint | boolean | symbol | null | undefined

/**
 * Reference-ish built-ins we deliberately leave untouched: recursing into their
 * method surface would produce garbage (`Date` → `{}`), and Map/Set contents are
 * not reachable as properties anyway. Map/Set extend their Readonly* variants,
 * so the readonly forms cover both.
 */
type Untouched = AnyFunction | Date | ReadonlyMap<unknown, unknown> | ReadonlySet<unknown>

/**
 * Recursive Partial.
 *
 * Branch order matters: functions/Date/Map/Set are objects too, so they must be
 * intercepted before the object branch. Arrays and tuples get a homomorphic map
 * WITHOUT the `?` modifier — elements are recursed but a tuple keeps its length
 * and an array does not become `(E | undefined)[]`. Plain objects get the same
 * homomorphic map WITH `?`.
 */
export type DeepPartial<T> = T extends Primitive
  ? T
  : T extends Untouched
    ? T
    : T extends readonly unknown[]
      ? { [I in keyof T]: DeepPartial<T[I]> }
      : { [K in keyof T]?: DeepPartial<T[K]> }

/**
 * Recursive Readonly. A single homomorphic map handles objects, arrays, and
 * tuples alike: mapping `readonly [K in keyof T]` over `E[]` yields
 * `readonly E[]` and over `[A, B]` yields `readonly [A, B]`.
 */
export type DeepReadonly<T> = T extends Primitive
  ? T
  : T extends Untouched
    ? T
    : { readonly [K in keyof T]: DeepReadonly<T[K]> }

/** Strips `readonly` shallowly; homomorphic, so `?` survives. */
export type Mutable<T> = { -readonly [K in keyof T]: T[K] }

/**
 * Distributes over K: for each candidate key P, "P is required, the other
 * candidates stay optional" — then unions the combinations. `-?` prevents an
 * optional source key from injecting `undefined` into the indexed union.
 */
export type RequireAtLeastOne<T, K extends keyof T = keyof T> = Omit<T, K> &
  { [P in K]-?: Required<Pick<T, P>> & Partial<Pick<T, Exclude<K, P>>> }[K]

/**
 * The `{} extends Pick<T, K>` probe reads the `?` modifier itself: an empty
 * object satisfies `{ k?: V }` but never `{ k: V }` — even when V includes
 * `undefined`. That distinction is exactly what exactOptionalPropertyTypes
 * enforces, so classifying by value type would be wrong here.
 */
export type OptionalKeys<T> = {
  [K in keyof T]-?: {} extends Pick<T, K> ? K : never
}[keyof T]

/** Complement of OptionalKeys — same probe, inverted arms. */
export type RequiredKeys<T> = {
  [K in keyof T]-?: {} extends Pick<T, K> ? never : K
}[keyof T]

/**
 * `T` if it fits `Shape` with no excess keys, else `never`. A bare conditional
 * cannot reject excess properties at an assignment site — it needs a generic
 * function boundary (see `exact`) where T is inferred from the actual value.
 */
export type Exact<T, Shape> = T extends Shape
  ? Exclude<keyof T, keyof Shape> extends never
    ? T
    : never
  : never

/**
 * Identity function that rejects excess properties. Intersecting the parameter
 * with `Exact<T, Shape>` collapses it to `never` whenever T carries keys beyond
 * Shape — including for widened (non-literal) values, which plain excess
 * property checks let through.
 */
export function exact<Shape>(): <T extends Shape>(value: T & Exact<T, Shape>) => Shape {
  return (value) => value
}
