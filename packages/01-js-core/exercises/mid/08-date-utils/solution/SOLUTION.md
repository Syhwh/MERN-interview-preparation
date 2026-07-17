# Solution notes — Date Utils (UTC)

## Approach

Everything routes through epoch milliseconds and UTC accessors, which sidesteps timezone
drift and makes immutability trivial:

- `addDays` reads the argument's `getTime()` and adds `n * 86_400_000`, returning a brand
  new `Date`. Because DST doesn't exist in UTC, a "day" is always exactly 86.4M ms.
- `startOfDayUTC` rebuilds the date from its UTC year/month/day via `Date.UTC`, dropping
  the time-of-day — again a new object.
- `diffInDays` normalizes both operands to UTC midnight first, then floors the ms
  difference over one day. Normalizing means a 23:00→01:00 pair across midnight counts as
  one whole calendar day, not zero.
- `formatISODate` pulls the UTC parts, remembers `getUTCMonth()` is 0-based, and pads.
- `isWeekendUTC` checks `getUTCDay()` against `0` (Sun) and `6` (Sat).

## Key decisions & tradeoffs

- **Epoch-ms arithmetic over `setUTCDate`.** `setUTCDate` would mutate the argument;
  building from `getTime()` (or `Date.UTC`) guarantees a fresh object. This is the
  immutability contract the tests assert directly.
- **UTC-only accessors.** Using `getUTCFullYear`/`getUTCDate` instead of `getFullYear`/
  `getDate` means the same input yields the same output on any machine. Mixing local and
  UTC accessors is the classic source of off-by-one-day bugs.
- **`diffInDays` floors after normalizing.** Comparing raw timestamps would let a few
  hours of time-of-day tip a whole-day count; snapping both to midnight first makes the
  result a clean calendar-day delta.

## Complexity

- All five functions are O(1).

## What interviewers probe next

- *"Does `addDays` handle DST?"* — In UTC there is no DST, so a fixed 86.4M-ms day is
  exact. In *local* time it would not be; that's a reason to keep this UTC-only.
- *"Why normalize before diffing?"* — Without it, `diffInDays(Jan 2 01:00, Jan 1 23:00)`
  would be `0` (only 2 hours apart) instead of `1` calendar day. Midnight-snapping fixes
  it.
- *"How would you extend to `addMonths`?"* — Months have variable length, so ms math
  breaks down; you'd use `setUTCMonth` on a clone and decide how to handle overflow
  (Jan 31 + 1 month → Feb 28 vs Mar 3).
