# 08 — Date Utils (UTC)

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: Date, UTC arithmetic, immutability, formatting

## Statement

Date handling is where "it works on my machine" goes to die — timezones, mutation, and
month-boundary math turn one-liners into bug factories. This toolkit sticks to a single
discipline that dodges most of it: **everything operates in UTC**, and no function ever
mutates the `Date` it's handed.

Implement five pure functions with **no date libraries** — plain `Date` and its UTC
accessors only.

## Requirements

1. `addDays(date, n)` — returns a **new** `Date`, `n` days after `date` (UTC). `n` may be
   negative. The input `Date` is never mutated.
2. `diffInDays(a, b)` — the whole number of calendar days from `b` to `a` (i.e. `a - b`),
   computed as `floor((startOfDayUTC(a) - startOfDayUTC(b)) / oneDay)`. Can be negative.
3. `startOfDayUTC(date)` — a **new** `Date` at `00:00:00.000` UTC of `date`'s UTC day.
4. `formatISODate(date)` — the UTC calendar date as `'YYYY-MM-DD'`, zero-padded.
5. `isWeekendUTC(date)` — `true` if `date`'s UTC weekday is Saturday or Sunday.

## Edge cases you must handle

- Month and year boundary crossings: `addDays(Dec 31, 1)` lands on Jan 1 of the next
  year; `addDays(Jan 31, 1)` lands on Feb 1; `addDays(2024-02-28, 1)` lands on the leap
  day `2024-02-29`.
- Negative `n` in `addDays`, and negative results from `diffInDays` (when `a` is before `b`).
- `diffInDays` compares **UTC midnights**, so any time-of-day difference is ignored (two
  timestamps on the same UTC day differ by `0`).
- `formatISODate` uses the **0-based** `getUTCMonth()` (December → `12`) and zero-pads the
  year to four digits (year `476` → `'0476'`).
- **No mutation**: after any call, the original `Date`'s `getTime()` is unchanged, and
  functions that produce a `Date` return a **new** instance.

## Constraints

- No external libraries. Plain modern JS (ESM).
- UTC only — use `getUTC*` / `setUTC*` / `Date.UTC`, never the local-time accessors.
- Pure — always return new `Date` objects; never write through the argument.

## Example

```js
const d = new Date(Date.UTC(2024, 11, 31)) // 2024-12-31

formatISODate(addDays(d, 1))     // '2025-01-01'
formatISODate(addDays(d, -1))    // '2024-12-30'
diffInDays(new Date(Date.UTC(2024, 0, 10)), new Date(Date.UTC(2024, 0, 1))) // 9
formatISODate(startOfDayUTC(d))  // '2024-12-31'
isWeekendUTC(new Date(Date.UTC(2024, 0, 6))) // true (Saturday)
```

## What a strong answer looks like

- Builds new `Date`s via `Date.UTC(...)` or clones (`new Date(date.getTime())`) and never
  calls a `setUTC*` on the argument — immutability you can see at a glance.
- Uses UTC accessors exclusively, so results don't shift with the machine's timezone.
- `diffInDays` normalizes both sides to UTC midnight before dividing, so a few hours of
  time-of-day difference never rounds a whole day the wrong way.
- `formatISODate` zero-pads with a small helper (or `padStart`) and remembers that
  `getUTCMonth()` is 0-based.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/08-date-utils` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/08-date-utils` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
