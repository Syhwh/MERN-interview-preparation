# Solution notes — Destructuring and Spread

## Approach

- `swap` destructures `const [a, b] = pair` and returns a new `[b, a]`.
- `mergeConfig` spreads `{ ...defaults, ...overrides }` — later keys win, so overrides
  take precedence, and the result is a fresh object.
- `head` destructures the first slot: `const [first] = arr` (naturally `undefined` when
  empty).
- `rest` uses a rest element after a hole: `const [, ...tail] = arr` collects everything
  after the first into a new array.

## Key decisions

- **Destructuring reads; spread builds.** Destructuring (`const [a, b] = pair`,
  `const [first, ...tail] = arr`) pulls values *out* of a structure by shape. Spread
  (`{ ...a, ...b }`, `[ ...a ]`) copies values *into* a new structure. This exercise pairs
  the two.
- **Order decides the winner in a spread merge.** `{ ...defaults, ...overrides }` writes
  `defaults` first, then `overrides` overwrites any shared keys — put the winner last.
- **Both operations are non-mutating.** A fresh literal / spread never touches the inputs,
  so `mergeConfig` and `rest` return new values and leave `defaults`, `overrides`, `arr`
  exactly as they were.

## What interviewers probe next

- *"Which side of the merge wins, and how would you flip it?"* — The last-spread side.
  `{ ...overrides, ...defaults }` would make defaults win instead.
- *"Is the merge deep?"* — No. Spread is a shallow copy; a nested object under a shared key
  is taken wholesale from the winning side, not merged recursively.
- *"What does `head([])` return?"* — `undefined`, because destructuring a missing slot
  yields `undefined`. `rest([])` and `rest([x])` both return `[]`.
