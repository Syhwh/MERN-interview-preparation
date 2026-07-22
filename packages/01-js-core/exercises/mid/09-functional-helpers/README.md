# 09 — Functional Helpers

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: higher-order functions, composition, memoization, closures

## Statement

Function composition is the glue of a functional codebase: instead of nesting calls or
threading temporary variables, you build a pipeline of small transforms and let data flow
through it. This exercise is the minimal composition toolkit — the pieces you'd reach for
to assemble readable data pipelines and wrap predicates.

Implement five helpers. All are pure factories: they take functions and return new
functions, never mutating anything.

## Requirements

1. `pipe(...fns)` — returns a function that applies `fns` **left → right**: the first
   function receives the arguments, and each result feeds the next. With no functions,
   the result is the identity function (returns its single argument unchanged).
2. `compose(...fns)` — the same, but **right → left**. With no functions, identity.
3. `memoizeSimple(fn)` — returns a single-argument memoized version of `fn`, backed by a
   `Map` keyed on the argument. `fn` runs at most once per distinct key; distinct keys are
   never confused.
4. `negate(pred)` — returns a predicate that returns the boolean negation of
   `pred(...args)`.
5. `tap(fn)` — returns a function that calls `fn(value)` for its side effect, then returns
   `value` unchanged (handy for logging inside a pipe).

## Edge cases you must handle

- `pipe()` and `compose()` with **no functions** behave as identity.
- A single-function `pipe`/`compose` just applies that function.
- `memoizeSimple` calls `fn` exactly once per distinct key and returns the cached result
  on repeat calls; different keys produce different results. It caches a **falsy or
  `undefined`** result too (membership is checked with `Map.has`, not truthiness), keys by
  **SameValueZero** (so `NaN` is one stable key), and never confuses a number with its
  string form. Independent memoized functions keep independent caches.
- `negate` flips `true` ⇄ `false`, forwards **all** arguments to the predicate, and
  coerces truthy/falsy to a real boolean.
- `tap` returns its **input** (not `fn`'s return value) and still runs the side-effecting
  function.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `pipe`/`compose` pass **all** arguments to the first function in the chain, then thread
  single values through the rest.

## Examples and mental model

Every helper in this exercise has **two call stages**:

```js
const configuredFunction = helper(functions) // stage 1: store/configure functions
const result = configuredFunction(values)    // stage 2: supply runtime values
```

The first stage does not process the runtime value. It returns a new function that waits
for that value. A compact expression such as `pipe(add, double)(3, 4)` is simply those two
calls written together.

### `pipe`: left to right

```js
const add = (a, b) => a + b
const double = (n) => n * 2
const asLabel = (n) => `Result: ${n}`

const calculate = pipe(add, double, asLabel) // configure the pipeline
calculate(3, 4)                              // 'Result: 14'
```

Execution trace:

```text
add(3, 4)       → 7     first function receives ALL initial arguments
double(7)       → 14    later functions receive one previous result
asLabel(14)     → "Result: 14"
```

With no functions, the returned function is the identity function:

```js
const unchanged = pipe()
unchanged(99) // 99
```

### `compose`: right to left

`compose` has the same two-stage call shape, but the rightmost function runs first.

```js
const add = (a, b) => a + b
const double = (n) => n * 2

const calculate = compose(double, add)
calculate(3, 4) // 14
```

Execution trace:

```text
add(3, 4) → 7      rightmost function receives ALL initial arguments
double(7) → 14     move left using the previous result
```

Order changes the answer:

```js
const inc = (n) => n + 1
const double = (n) => n * 2

pipe(inc, double)(5)    // 12: double(inc(5))
compose(inc, double)(5) // 11: inc(double(5))
```

### `memoizeSimple`: remember one result per key

```js
let calls = 0
const square = memoizeSimple((n) => {
  calls += 1
  return n * n
})

square(4) // 16; computed, calls === 1
square(4) // 16; cached,   calls === 1
square(5) // 25; computed, calls === 2
```

The returned function owns its cache through a closure. Repeating the same key reuses the
stored value; a different key runs the original function again.

### `negate`: create the opposite predicate

```js
const isBetween = (value, min, max) => min <= value && value <= max
const isOutside = negate(isBetween)

isOutside(5, 1, 10)  // false
isOutside(20, 1, 10) // true
```

All arguments are forwarded to the original predicate, and its result is converted to the
opposite boolean.

### `tap`: perform a side effect without changing the flowing value

```js
const seen = []
const record = tap((value) => {
  seen.push(value)
  return 'ignored'
})

record(42) // 42 — returns the INPUT, not the callback's return value
seen       // [42]
```

This makes `tap` useful in the middle of a pipeline for logging, measurement, or debugging.

## What a strong answer looks like

- `pipe`/`compose` implemented with `reduce`/`reduceRight` over the function list — the
  empty case falls out naturally as identity, no special-casing needed.
- `pipe` forwards *all* initial arguments to the first function (`fns[0](...args)`), not
  just the first argument.
- `memoizeSimple` leans on a `Map` (not a plain object) so keys keep their type and
  SameValueZero semantics, and checks membership with `has` rather than truthiness.
- `negate` returns a real boolean (`!pred(...)`), and `tap` is a one-liner that resists
  the temptation to return `fn(value)`.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/09-functional-helpers` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/09-functional-helpers` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
