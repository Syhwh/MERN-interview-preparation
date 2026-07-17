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
  throw new Error('Not implemented')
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
  throw new Error('Not implemented')
}

/* -------------------------------------------------------------------------- */
/* MyAwaited — recursive thenable unwrapping, from scratch                     */
/* -------------------------------------------------------------------------- */

/**
 * TODO: unwrap nested promises/thenables. `null | undefined` pass through;
 * anything with a `then` whose first callback takes `value: V` recurses on `V`;
 * every non-thenable is returned unchanged.
 */
export type MyAwaited<T> = never // TODO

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
  // `any[]` (not `Array<(input: any) => any>`) so the implementation stays
  // compatible with the overloads even while `MyAwaited` is the `never` stub.
  ...fns: any[]
): Promise<unknown> {
  throw new Error('Not implemented')
}
