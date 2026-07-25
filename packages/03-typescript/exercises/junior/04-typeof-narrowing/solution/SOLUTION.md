# Solution notes — Typeof Narrowing

## Approach

- **`format`** — `if (typeof x === 'string') return x.toUpperCase()`. Inside that guard
  `x` is `string`, so the method is available with no cast. After the `return`, `x` is
  `number`, so `x.toFixed(2)` type-checks.
- **`lengthOf`** — same shape, but here the narrowing is *load-bearing*: `.trim()` exists
  only on `string`. Calling it without narrowing is a compile error, which is the point —
  the error is TypeScript stopping a real bug. The array branch uses `.length` directly.
- **`describeValue`** — narrow `null` out first with `x === null`, then split the leftover
  `string | number` with `typeof`. Order matters: removing `null` early leaves a clean
  two-member union for the `typeof` check.

## Key decisions & tradeoffs

- **`x === null` over `if (x)`** — a truthiness test removes `null` *and* `undefined`
  *and* `''` *and* `0`. For `describeValue` that would misreport the empty string and zero
  as `"nothing"`. `=== null` removes exactly `null`, so falsy-but-present values survive.
  (`x == null` with `==` would also catch `undefined`, which isn't in this union.)
- **No casts** — `(x as string)` compiles but lies: if `x` is actually a number at
  runtime, `.toUpperCase()` throws. A `typeof` guard is checked at runtime *and*
  understood by the compiler, so the types and the behavior agree.
- **Why `unknown[]` and not `any[]`** — the array's element type is irrelevant here, but
  `unknown[]` keeps element access honest (you can't do anything with an element without
  checking it), whereas `any[]` would silently disable type-checking on the contents.

## What interviewers probe next

- *"What is control-flow narrowing?"* — The compiler tracks which union members remain
  possible along each path. A `typeof`/`=== null` check, an early `return`, or a `throw`
  all remove members for the code that follows.
- *"When does `typeof` stop being enough?"* — For objects (`typeof x === 'object'` covers
  arrays, `null`, and every object). Then you narrow with `Array.isArray`, the `in`
  operator, a discriminant property, or a user-defined type guard — the toolkit mid/02
  builds.
- *"Why did the compiler reject `.trim()` before narrowing?"* — Because `.trim()` isn't on
  `unknown[]`; the union only guarantees the members *both* share. Narrowing is how you
  earn access to the member-specific API.
