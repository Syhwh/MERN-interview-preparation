// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Date utility helpers (UTC-based). See README.md for the full contract.
 */

/** A new Date `n` days after `date` (UTC). `n` may be negative. Never mutates `date`. */
export function addDays(date: Date, n: number): Date {
  void date
  void n
  throw new Error('Not implemented')
}

/** Whole calendar days from `b` to `a` (a - b), floor of the UTC-midnight difference. */
export function diffInDays(a: Date, b: Date): number {
  void a
  void b
  throw new Error('Not implemented')
}

/** A new Date at 00:00:00.000 UTC of `date`'s UTC day. */
export function startOfDayUTC(date: Date): Date {
  void date
  throw new Error('Not implemented')
}

/** The UTC calendar date as 'YYYY-MM-DD', zero-padded. */
export function formatISODate(date: Date): string {
  void date
  throw new Error('Not implemented')
}

/** True if `date`'s UTC weekday is Saturday or Sunday. */
export function isWeekendUTC(date: Date): boolean {
  void date
  throw new Error('Not implemented')
}
