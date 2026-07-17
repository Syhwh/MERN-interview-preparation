# Solution notes — Function Types

## Approach

- **`Callback<T>`** — `(err: Error | null, value?: T) => void`. The optional `value`
  encodes the Node convention: on the error path there is no value, so at the call site
  `value` reads as `T | undefined` and forces the caller to check.
- **`EventHandler<T>`** — `(event: T) => void`. A one-argument sink; the generic pins
  the payload type.
- **`parseInput`** — two overload signatures (`string`, `number`) over one
  implementation typed with their union. The body does `new Date(x)` and rejects a
  `NaN` time.

## Key decisions & tradeoffs

- **Overloads vs a single `string | number` signature** — a single union signature would
  also accept the union at the call site and, more importantly, wouldn't let the two
  input kinds carry different documentation or (in a richer version) different return
  types. Overloads state the accepted shapes explicitly and keep the union
  implementation signature private.
- **`Number.isNaN(date.getTime())` over trusting `new Date`** — `new Date('nonsense')`
  doesn't throw; it yields an object whose `getTime()` is `NaN`. Returning that would
  push the failure downstream to some unrelated line. Throwing at the parse boundary
  keeps the bad value from propagating.
- **Optional `value` in `Callback`** — under `exactOptionalPropertyTypes`, `value?: T`
  means the parameter may be omitted entirely; the handler sees `T | undefined`. That is
  the honest type for a callback that is sometimes an error call.

## Complexity

- `parseInput` is O(1) (plus whatever the platform `Date` parser costs on the string).

## What interviewers probe next

- *"Why overloads instead of `(x: string | number): Date`?"* — Overloads document the
  exact accepted inputs and let each input kind evolve independently (e.g. a future
  `parseInput(x: Date): Date`); the union implementation signature stays private so
  callers can't pass the union directly.
- *"Why can't callers use the implementation signature?"* — When overloads are present,
  TypeScript hides the implementation signature from the public type; only the listed
  overloads are callable. That's what stops `parseInput` from accepting `string | number`.
- *"What's wrong with returning `new Date(x)` directly?"* — It can be an `Invalid Date`.
  The type says `Date`, so the invalidity is invisible until something reads it. Validate
  and throw so the contract ("returns a usable Date") is true.
