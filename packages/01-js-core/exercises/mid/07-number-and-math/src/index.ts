/**
 * Number and math helpers. See README.md for the full contract.
 */

/** Constrain `n` to the inclusive range [min, max]. */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Round `n` to `decimals` decimal places (standard half-up scaling). */
export function roundTo(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

/** Half-open membership: true iff start <= n < end. */
export function inRange(n: number, start: number, end: number): boolean {
  void n;
  void start;
  void end;
  throw new Error('Not implemented');
}

/** Arithmetic mean of `arr`. Empty array → NaN. */
export function average(arr: number[]): number {
  return (
    arr.reduce((acc, current) => {
      if (Number.isNaN(current)) {
        return NaN;
      }
      return acc + current;
    }) / arr.length
  );
}

/**
 * Numbers from `start` up to (exclusive) `end`, stepping by the magnitude `step`.
 * Direction is inferred from start vs end. start === end → [].
 */
export function range(start: number, end: number, step: number = 1): number[] {
  void start;
  void end;
  void step;
  throw new Error('Not implemented');
}
