const ONE_DAY_MS = 86_400_000

/**
 * A new Date `n` days after `date` (UTC). `n` may be negative. Never mutates `date`.
 */
export function addDays(date, n) {
  // Clone via epoch ms, then shift by whole days — no setUTC* on the argument.
  return new Date(date.getTime() + n * ONE_DAY_MS)
}

/**
 * Whole calendar days from `b` to `a` (a - b), floor of the UTC-midnight difference.
 */
export function diffInDays(a, b) {
  const diff = startOfDayUTC(a).getTime() - startOfDayUTC(b).getTime()
  return Math.floor(diff / ONE_DAY_MS)
}

/**
 * A new Date at 00:00:00.000 UTC of `date`'s UTC day.
 */
export function startOfDayUTC(date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
}

/**
 * The UTC calendar date as 'YYYY-MM-DD', zero-padded.
 */
export function formatISODate(date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * True if `date`'s UTC weekday is Saturday or Sunday.
 */
export function isWeekendUTC(date) {
  const day = date.getUTCDay()
  return day === 0 || day === 6
}
