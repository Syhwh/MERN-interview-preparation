# 06 — Unions and Exhaustiveness

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: discriminated unions, narrowing on a tag, exhaustive `switch`, `assertNever`

## Statement

A discriminated union is the type-safe way to model "one of several shapes of data".
Given a `Shape` union tagged by `kind`, compute each shape's area with a `switch` that
the compiler proves is exhaustive.

```ts
type Shape =
  | { kind: 'circle'; r: number }
  | { kind: 'square'; side: number }
  | { kind: 'triangle'; base: number; height: number }

function area(s: Shape): number
```

## Requirements

1. **`area`** switches on `s.kind`. Inside each `case`, `s` is narrowed to that variant,
   so its fields are available without a cast:
   - circle → `π · r²`
   - square → `side²`
   - triangle → `½ · base · height`
2. The `default` branch calls an `assertNever(s: never)` helper. Because the switch is
   exhaustive, `s` is `never` there and it compiles; if someone later adds a fourth
   `Shape` variant and forgets a `case`, that `default` line **stops compiling** — a
   compile-time nudge to handle the new shape.

## Edge cases you must handle

- Zero-sized shapes (`r: 0`, `side: 0`, `base: 0`) → area `0`
- Dispatch is driven solely by `kind`, not by which fields happen to be present

## Constraints

- No external libraries. Strict TS must pass (`noFallthroughCasesInSwitch` is on).
- No casts inside the cases — rely on the discriminated-union narrowing.
- The `default` branch must use an `assertNever`-style `never` guard, not a thrown
  string or a silent `return 0`.

## Example

```ts
area({ kind: 'circle', r: 2 }) // 12.566…
area({ kind: 'square', side: 3 }) // 9
area({ kind: 'triangle', base: 3, height: 4 }) // 6
```

Adding `| { kind: 'hexagon'; side: number }` to `Shape` without a new `case` makes the
`assertNever(s)` call a type error — that's the exhaustiveness check doing its job.

## What a strong answer looks like

- Switches on the `kind` discriminant and lets narrowing expose the per-variant fields,
  never reaching for `as` or `!`
- Ends the switch with `default: return assertNever(s)` and can explain that the
  `never` parameter is what turns a missing case into a compile error
- Knows why `default: return 0` (or a thrown string) is worse: it silences the very
  signal exhaustiveness is meant to give you
- Understands discriminated unions vs a flat `{ kind: string; r?: number; side?: number }`
  bag, and why the union keeps impossible field combinations unrepresentable

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/06-unions-and-exhaustiveness`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/06-unions-and-exhaustiveness`
