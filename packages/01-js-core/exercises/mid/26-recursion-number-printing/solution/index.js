/**
 * Generate sequences and formatted output recursively — no loops.
 * See README.md for the full contract.
 */

export function range(from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to)) {
    // Guard first: non-integer bounds never reach `from === to`, so a naive recurse
    // would overshoot forever and blow the stack. Fail loud and fast instead.
    throw new RangeError('range requires integer bounds')
  }
  if (from === to) return [from] // base case: a single element
  const step = from < to ? 1 : -1 // direction falls out of the sign
  return [from, ...range(from + step, to)]
}

// --- numberToWords ---------------------------------------------------------

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
  'sixteen', 'seventeen', 'eighteen', 'nineteen',
]
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
// Scale word per thousand-group index: 0 = units, 1 = thousand, 2 = million, ...
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion']

/** Words for 1–99 (no leading zero group ever reaches here). */
function underHundred(n) {
  if (n < 20) return ONES[n]
  const tens = TENS[Math.floor(n / 10)]
  const ones = n % 10
  return ones === 0 ? tens : `${tens}-${ONES[ones]}` // hyphenate 21–99
}

/** Words for 1–999. */
function underThousand(n) {
  if (n < 100) return underHundred(n)
  const hundreds = `${ONES[Math.floor(n / 100)]} hundred`
  const rest = n % 100
  return rest === 0 ? hundreds : `${hundreds} ${underHundred(rest)}`
}

/** Recurse over thousand-groups from least to most significant, tagging scales. */
function groups(n, scaleIndex) {
  if (n === 0) return '' // base case: nothing left to spell
  const chunk = n % 1000
  const higher = groups(Math.floor(n / 1000), scaleIndex + 1)
  const scale = SCALES[scaleIndex]
  const words = chunk === 0 ? '' : `${underThousand(chunk)}${scale ? ` ${scale}` : ''}`
  return [higher, words].filter(Boolean).join(' ')
}

export function numberToWords(n) {
  if (!Number.isInteger(n)) {
    throw new RangeError(`numberToWords expects an integer, received ${String(n)}`)
  }
  if (n === 0) return 'zero' // the only case where a zero group produces a word
  if (n < 0) return `negative ${numberToWords(-n)}`
  return groups(n, 0)
}

// --- pyramid ---------------------------------------------------------------

/** Row k: the digits 1..k concatenated, built recursively. */
function pyramidRow(k) {
  if (k === 1) return '1'
  return `${pyramidRow(k - 1)}${k}`
}

export function pyramid(n) {
  if (!Number.isInteger(n)) {
    // A fractional n never lands on the `n <= 0` base case and recurses forever.
    throw new RangeError('pyramid requires an integer row count')
  }
  if (n <= 0) return [] // base case: empty pyramid
  return [...pyramid(n - 1), pyramidRow(n)]
}
