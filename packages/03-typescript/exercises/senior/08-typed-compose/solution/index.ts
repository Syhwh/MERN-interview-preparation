/**
 * Typed compose — pipe, flow, MyAwaited, and pipeAsync.
 * See README.md for the full contract.
 *
 * The variadic `any` needed to make overloads and their implementation
 * compatible is confined to the implementation signatures below; no `any`
 * surfaces in any inferred result type.
 */

/* -------------------------------------------------------------------------- */
/* pipe — data-first, left-to-right                                           */
/* -------------------------------------------------------------------------- */

export function pipe<A>(value: A): A
export function pipe<A, B>(value: A, ab: (a: A) => B): B
export function pipe<A, B, C>(value: A, ab: (a: A) => B, bc: (b: B) => C): C
export function pipe<A, B, C, D>(
  value: A,
  ab: (a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
): D
export function pipe<A, B, C, D, E>(
  value: A,
  ab: (a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
): E
export function pipe<A, B, C, D, E, F>(
  value: A,
  ab: (a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
): F
export function pipe<A, B, C, D, E, F, G>(
  value: A,
  ab: (a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
  fg: (f: F) => G,
): G
export function pipe<A, B, C, D, E, F, G, H>(
  value: A,
  ab: (a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
  fg: (f: F) => G,
  gh: (g: G) => H,
): H
export function pipe<A, B, C, D, E, F, G, H, I>(
  value: A,
  ab: (a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
  fg: (f: F) => G,
  gh: (g: G) => H,
  hi: (h: H) => I,
): I
export function pipe(value: unknown, ...fns: Array<(input: any) => any>): unknown {
  return fns.reduce((acc, fn) => fn(acc), value)
}

/* -------------------------------------------------------------------------- */
/* flow — point-free, left-to-right                                           */
/* -------------------------------------------------------------------------- */

export function flow(): <T>(value: T) => T
export function flow<A extends unknown[], B>(ab: (...a: A) => B): (...a: A) => B
export function flow<A extends unknown[], B, C>(
  ab: (...a: A) => B,
  bc: (b: B) => C,
): (...a: A) => C
export function flow<A extends unknown[], B, C, D>(
  ab: (...a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
): (...a: A) => D
export function flow<A extends unknown[], B, C, D, E>(
  ab: (...a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
): (...a: A) => E
export function flow<A extends unknown[], B, C, D, E, F>(
  ab: (...a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
): (...a: A) => F
export function flow<A extends unknown[], B, C, D, E, F, G>(
  ab: (...a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
  fg: (f: F) => G,
): (...a: A) => G
export function flow<A extends unknown[], B, C, D, E, F, G, H>(
  ab: (...a: A) => B,
  bc: (b: B) => C,
  cd: (c: C) => D,
  de: (d: D) => E,
  ef: (e: E) => F,
  fg: (f: F) => G,
  gh: (g: G) => H,
): (...a: A) => H
export function flow(
  ...fns: Array<(...args: any[]) => any>
): (...args: any[]) => unknown {
  return (...args: unknown[]): unknown => {
    let result: unknown = args[0]
    fns.forEach((fn, index) => {
      result = index === 0 ? fn(...args) : fn(result)
    })
    return result
  }
}

/* -------------------------------------------------------------------------- */
/* MyAwaited — recursive thenable unwrapping, from scratch                     */
/* -------------------------------------------------------------------------- */

/**
 * Unwrap nested promises/thenables. `null | undefined` pass through; anything
 * with a `then` whose first callback takes `value: V` recurses on `V`; every
 * non-thenable is returned unchanged.
 */
export type MyAwaited<T> = T extends null | undefined
  ? T
  : T extends { then(onfulfilled: infer F, ...rest: never[]): unknown }
    ? F extends (value: infer V, ...rest: never[]) => unknown
      ? MyAwaited<V>
      : never
    : T

/* -------------------------------------------------------------------------- */
/* pipeAsync — sequential, sync-or-async steps                                */
/* -------------------------------------------------------------------------- */

export function pipeAsync<A>(value: A): Promise<MyAwaited<A>>
export function pipeAsync<A, B>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
): Promise<MyAwaited<B>>
export function pipeAsync<A, B, C>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
  bc: (b: MyAwaited<B>) => C,
): Promise<MyAwaited<C>>
export function pipeAsync<A, B, C, D>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
  bc: (b: MyAwaited<B>) => C,
  cd: (c: MyAwaited<C>) => D,
): Promise<MyAwaited<D>>
export function pipeAsync<A, B, C, D, E>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
  bc: (b: MyAwaited<B>) => C,
  cd: (c: MyAwaited<C>) => D,
  de: (d: MyAwaited<D>) => E,
): Promise<MyAwaited<E>>
export function pipeAsync<A, B, C, D, E, F>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
  bc: (b: MyAwaited<B>) => C,
  cd: (c: MyAwaited<C>) => D,
  de: (d: MyAwaited<D>) => E,
  ef: (e: MyAwaited<E>) => F,
): Promise<MyAwaited<F>>
export function pipeAsync<A, B, C, D, E, F, G>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
  bc: (b: MyAwaited<B>) => C,
  cd: (c: MyAwaited<C>) => D,
  de: (d: MyAwaited<D>) => E,
  ef: (e: MyAwaited<E>) => F,
  fg: (f: MyAwaited<F>) => G,
): Promise<MyAwaited<G>>
export function pipeAsync<A, B, C, D, E, F, G, H>(
  value: A,
  ab: (a: MyAwaited<A>) => B,
  bc: (b: MyAwaited<B>) => C,
  cd: (c: MyAwaited<C>) => D,
  de: (d: MyAwaited<D>) => E,
  ef: (e: MyAwaited<E>) => F,
  fg: (f: MyAwaited<F>) => G,
  gh: (g: MyAwaited<G>) => H,
): Promise<MyAwaited<H>>
export async function pipeAsync(
  value: unknown,
  // `any[]` (not `Array<(input: any) => any>`) keeps this implementation
  // signature compatible with the overloads regardless of how `MyAwaited`
  // narrows each step's parameter — the sanctioned variadic-plumbing `any`.
  ...fns: any[]
): Promise<unknown> {
  let acc = await value
  for (const fn of fns) {
    // Sequential by contract: each step sees the awaited result of the last.
    acc = await fn(acc)
  }
  return acc
}
