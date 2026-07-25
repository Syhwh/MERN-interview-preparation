/**
 * Typed compose — pipe, flow, MyAwaited, and pipeAsync.
 * See README.md for the full contract.
 *
 * Designing the *types* is the exercise. Each function below ships only its
 * implementation signature (the loose `any`-tolerant one that makes a variadic
 * body compile). Your job is to add the typed public surface — the overload set
 * (or a recursive type) — so that every case in `typed-compose.test-d.ts`
 * type-checks with full inference and no `any` leaks into a result type.
 *
 * What must type-check (see the .test-d.ts for exact expectations):
 * - `pipe(value, ab, bc, …)` infers the result as the return type of the last
 *   function, threading each step's output into the next; `pipe(value)` is the
 *   value's own type. Support up to 8 functions with full inference.
 * - `flow(ab, bc, …)` returns a function whose parameters are the first
 *   function's parameters and whose result is the last function's return type.
 * - `pipeAsync(value, ab, bc, …)` is `pipe` for sync-or-async steps: each step
 *   sees the awaited output of the previous one, and the result is a
 *   `Promise<MyAwaited<last>>`.
 * - No `any` surfaces in any inferred result type; confine `any` to the
 *   implementation signatures.
 */

/* -------------------------------------------------------------------------- */
/* pipe — data-first, left-to-right                                           */
/* -------------------------------------------------------------------------- */

// TODO: add the typed overload set for `pipe` above this implementation signature.
export function pipe(value: unknown, ...fns: Array<(input: any) => any>): unknown {
  throw new Error('Not implemented')
}

/* -------------------------------------------------------------------------- */
/* flow — point-free, left-to-right                                           */
/* -------------------------------------------------------------------------- */

// TODO: add the typed overload set for `flow` above this implementation signature.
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
 * every non-thenable is returned unchanged. Do not use the built-in `Awaited`.
 */
export type MyAwaited<T> = never // TODO

/* -------------------------------------------------------------------------- */
/* pipeAsync — sequential, sync-or-async steps                                */
/* -------------------------------------------------------------------------- */

// TODO: add the typed overload set for `pipeAsync` above this implementation
// signature — each step receives `MyAwaited` of the previous step's output, and
// the result is `Promise<MyAwaited<last>>`.
export async function pipeAsync(
  value: unknown,
  ...fns: Array<(input: any) => any>
): Promise<unknown> {
  throw new Error('Not implemented')
}
