# Junior Tier — Exercise Index

22 pre-mid exercises for a learner a **placement assessment** routed below the mid tier.
They target basic *semantics*, not abstraction — value vs reference, scope, promise
sequencing, typing existing code. Present in `01-js-core`, `02-js-async`, and
`03-typescript` only (the other packages have no pre-mid gap).

**How you get here:** take a placement assessment (`packages/<pkg>/<PKG>-assessments/placement`).
If a thread comes out **shaky**, it points you at the junior exercises below; do them, then
**re-take** that thread. Every junior exercise names its **mid successor**, so once it's
green you know where to rejoin the mid tier.

Junior exercises are the most prescriptive in the repo — exact signatures, explicit
restrictions, worked input→output examples, a "what NOT to do" list, a partial `src/`
scaffold (plumbing written, `// TODO` at the teaching points), and progressive hints in
`<details>` blocks. Paths: `packages/<pkg>/exercises/junior/<nn>-<slug>/`. Solve 01/02 in
**JavaScript or TypeScript** (dual stubs, delete the `// @unsolved` marker); 03 is TS-only.

## 01-js-core (8) — language semantics & first principles

| # | Exercise | Teaches | Feeds |
|---|---|---|---|
| 01 | `value-vs-reference` | copy-don't-mutate; aliasing | `mid/01-array-transforms`, `mid/02-object-utils` |
| 02 | `scope-and-closures` | closures capture independent state | `mid/04-closures-and-factories` |
| 03 | `array-methods` | map/filter/reduce/find, no hand loops | `mid/01-array-transforms` |
| 04 | `destructuring-and-spread` | destructuring, rest, immutable merge | `mid/02-object-utils` |
| 05 | `objects-and-access` | dot/bracket, optional chaining, entries | `mid/02-object-utils` |
| 06 | `string-basics` | string methods, template literals | `mid/03-string-toolkit` |
| 07 | `this-in-callbacks` | how `this` is lost and kept | `mid/11-classes-basics` |
| 08 | `equality-and-coercion` | `==` vs `===`, truthiness, NaN/±0 | `mid/06-flatten-and-count` |

## 02-js-async (8) — how promises sequence and fail

| # | Exercise | Teaches | Feeds |
|---|---|---|---|
| 01 | `callbacks-to-promises` | constructing a Promise, promisify | `mid/01-promisify` |
| 02 | `promise-chaining` | returning (not nesting) promises, one catch | `mid/02-fetch-with-timeout` |
| 03 | `async-await-basics` | async fns return promises; await unwraps | `mid/03-series-vs-parallel` |
| 04 | `sequential-vs-parallel` | await-loop vs `Promise.all`; timing shape | `mid/03-series-vs-parallel` |
| 05 | `try-catch-await` | try/catch/finally around await, don't swallow | `mid/09-async-retry-basic` |
| 06 | `timers` | setTimeout-as-promise, `Promise.race` timeout | `mid/04-poll-until` |
| 07 | `promise-all-settled` | `all` vs `allSettled`, partial failure | `mid/05-promise-all-basics` |
| 08 | `async-result-states` | model loading/error/data explicitly | `mid/02-fetch-with-timeout` |

## 03-typescript (6) — typing existing code without `any`

| # | Exercise | Teaches | Feeds |
|---|---|---|---|
| 01 | `annotate-js` | annotate parameters + return types | `mid/04-function-types` |
| 02 | `primitives-and-inference` | let/const inference, literal types | `mid/05-readonly-and-const` |
| 03 | `interfaces-vs-aliases` | interface vs type alias, unions | `mid/11-classes-and-interfaces`, `mid/02-type-narrowing` |
| 04 | `typeof-narrowing` | narrow a union so each branch is typed | `mid/02-type-narrowing` |
| 05 | `strict-null` | `?.`, `??`, optionals, no `!` | `mid/02-type-narrowing` |
| 06 | `function-and-array-types` | function-type aliases, tuples, generics-by-use | `mid/04-function-types` |

## Working a junior exercise

```bash
pnpm vitest run packages/01-js-core/exercises/junior/01-value-vs-reference
# when green, its README's Feeds line tells you which mid exercise is next
```

Once every shaky thread's junior exercises are green and you've re-placed, start the mid
tier — see [`MID.md`](./MID.md) and the full route in [`PATH.md`](./PATH.md).
