/**
 * TS placement — closed book. Implement every export below; bodies currently
 * throw. Thread 1 additionally requires reading real compiler errors first:
 * see src/broken.ts.txt and the README workflow.
 *
 * The signatures ARE the contract. Do not widen them, do not add `any`,
 * casts, or non-null `!` — the test suite contains type-level assertions
 * that fail `pnpm --filter @interview/03-typescript typecheck` the moment
 * a type is laundered.
 */

// ── Thread 1 · read-and-fix-a-compiler-error ────────────────────────────────

/**
 * Corrected `getLength` from broken.ts.txt: the compiler flagged a
 * possibly-undefined access. Return the string's length, or 0 when the
 * value is null or undefined.
 */
export function fixedGetLength(s: string | null | undefined): number {
  throw new Error('Not implemented')
}

/**
 * Corrected `applyDiscount` from broken.ts.txt: the compiler flagged
 * arithmetic on a string. `percent` must be a finite number in [0, 100];
 * anything else (including NaN and Infinity) throws a RangeError.
 * Returns `price` reduced by `percent` percent.
 */
export function fixedApplyDiscount(price: number, percent: number): number {
  throw new Error('Not implemented')
}

export type Status = 'draft' | 'published' | 'archived'

/**
 * Corrected `label` from broken.ts.txt: the compiler flagged a missing
 * return path. Every member of the union must produce a label:
 * 'draft' → 'Draft (not visible)', 'published' → 'Published (live)',
 * 'archived' → 'Archived (read-only)'.
 */
export function fixedLabel(status: Status): string {
  throw new Error('Not implemented')
}

// ── Thread 2 · annotate-existing-js ─────────────────────────────────────────

/**
 * Typed version of the JS `pluck` given in the README: map each item to the
 * value stored at `key`. The generic signature is what makes the result
 * element type follow the key — keep it.
 */
export function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  throw new Error('Not implemented')
}

/**
 * Typed version of the JS `getOrDefault` given in the README: the value at
 * `key`, or `fallback` when the key is absent. Falsy stored values (0, '',
 * false) are real values and must be returned, not replaced.
 * Note: under `noUncheckedIndexedAccess`, `record[key]` is `T | undefined` —
 * your implementation has to narrow it.
 */
export function getOrDefault<T>(record: Record<string, T>, key: string, fallback: T): T {
  throw new Error('Not implemented')
}

// ── Thread 3 · narrow-a-union ───────────────────────────────────────────────

/**
 * Narrow the union member by member (no casts):
 * - string → the string trimmed
 * - number → fixed to two decimals, e.g. 3.14159 → '3.14'
 * - null   → '(empty)'
 */
export function formatInput(x: string | number | null): string {
  throw new Error('Not implemented')
}

export type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; width: number; height: number }

/**
 * Describe a shape via its discriminant (no casts):
 * - circle → `circle r=<radius> area=<π·r² to two decimals>`
 * - rect   → `rect <width>x<height> area=<w·h to two decimals>`
 * e.g. 'circle r=2 area=12.57', 'rect 3x4 area=12.00'.
 */
export function describeShape(shape: Shape): string {
  throw new Error('Not implemented')
}
