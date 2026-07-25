# Spoiler Strip — packages/03-typescript (Job 1)

Scope: all 28 exercise READMEs (`exercises/mid/01–20`, `exercises/senior/01–08`).
Untouched: src/, test/, solution/, SOLUTION.md, tsconfigs, TS-assessments/.
Net diff: 362 lines deleted, 17 added (rewrites of mixed constraint/recipe bullets), across 28 files.

Arbiter rule applied: a deletion is good if it merely makes a test *undiscovered*;
kept if deletion would make a pinned contract *unguessable*. 50/50 → keep + note.
For two borderline items the tests were inspected read-only to arbitrate
(senior/05 `optional: true` marker, senior/07 `NoInfer` — neither is structurally
required by any test, so both were treated as technique leaks).

## Per-file

### mid/01-basic-generics
- Deleted: "What a strong answer looks like" (4 bullets: `noUncheckedIndexedAccess` trick, `#items` private field, `readonly T[]` rationale, inference advice).
- Kept under arbiter: edge list unchanged — all contract pins (`undefined` returns, peek non-mutation, instance isolation).

### mid/02-type-narrowing
- Deleted: strong-answer section (predicate-return advice, `.filter` narrowing, `assertNever` mechanism explanation, "reach Date by elimination" branch-ordering hint).
- Rewritten: two Constraints bullets ("Use `typeof` guards, not casts…" and "`describe` must reach Date by elimination…") merged to "No casts inside the guard bodies or in `describe`." — the no-cast constraint is genuine; `typeof`/elimination were the HOW.
- Kept: `assertNever` compile-time explanation in Requirement 3 (it's the required API contract; unguessable otherwise).

### mid/03-using-utility-types
- Deleted: strong-answer section (spread technique, destructure-and-rest recipe, Record exhaustiveness lecture).
- Kept: constraint "express signatures with the built-in utility types shown" — exercise contract.

### mid/04-function-types
- Deleted: strong-answer section (incl. the `Number.isNaN(date.getTime())` recipe).
- Kept under arbiter: constraint "two public overloads + one private implementation signature, not callable from outside" — type tests structurally require it (`parseInput(true)` must not compile); unguessable if removed.

### mid/05-readonly-and-const
- Deleted: strong-answer section (incl. `Object.freeze` returns `Readonly<T>` tip, `const` type-parameter pointer).
- Kept: "preserve literal element types without caller writing `as const`" — pinned contract; signature already shows `const T`.

### mid/06-unions-and-exhaustiveness
- Deleted: strong-answer section (4 bullets).
- Kept: Requirement 2's `assertNever` mechanism and post-Example "adding hexagon" note — both pin the required default-branch contract the type tests enforce.

### mid/07-index-signatures
- Deleted: strong-answer section (incl. `counts[key] ?? 0` recipe and `??` vs `||` tip).
- Trimmed: Constraints bullet — dropped "and the index read is `number | undefined`" teaching clause; kept "first increment starts from 0" (contract).
- Kept: "don't defeat noUncheckedIndexedAccess with `!`" — genuine constraint.

### mid/08-typed-config
- Deleted: strong-answer section (per-field coercer design, `Number.isInteger` recipe).
- Kept: full throw/default matrix — contract pins.

### mid/09-tuples-and-rest
- Deleted: strong-answer section (incl. the literal `[infer H, ...unknown[]]` / `[unknown, ...infer Rest]` answer patterns — biggest single leak in mid/).
- Deleted: "Use a single conditional with `infer` — no recursion needed" from Requirement 4; "Head/Tail are single-level conditional types — no recursive tuple walking" constraint; "(`slice`)" from tail constraint.
- Edited: Topics "basic `infer`" → "type-level tuple accessors" (technique token).
- Kept: `Head<[]>` is `never`; `Tail<[]>` is `[]` — pinned type contracts.

### mid/10-keyof-and-lookup
- Deleted: strong-answer section (incl. `Object.hasOwn` vs `in` recipe).
- Trimmed: Constraints — dropped "(`Object.hasOwn`)" token; kept "own properties only + works for non-literal objects" (contract: `toString` → false is tested).

### mid/11-classes-and-interfaces
- Deleted: strong-answer section (Map-backed storage, #private advice).
- Trimmed: "reach for a `Map`, not array scans" → "Storage should give O(1) id lookup." (perf contract stays, data-structure recipe goes).
- Kept: `override` constraint (config-enforced).

### mid/12-generic-classes
- Deleted: strong-answer section (Ok/Err arm design rationale, default-type-param reasoning, delegation advice).
- Kept under arbiter: Requirement text naming `Ok`/`Err` arms and `this is Ok<...>` guards — the type tests require these exact type surfaces; unguessable if removed.

### mid/13-access-modifiers
- Deleted: strong-answer section (4 bullets).
- Kept: parameter-property constraint — `.test-d.ts` checks visibility; it's the exercise's pinned surface.

### mid/14-method-decorators
- Deleted: strong-answer section (function-not-arrow tip, `WeakMap<This, Map>` recipe, generic signature recipe, `target.call(this, ...)` recipe).
- Trimmed: Constraints — "key the cache by the instance (a `WeakMap` is the natural choice)" → "must not leak memory across instances."
- Kept: stage-3 API description in Statement (`(target, context)`, return a replacement, preserve `this`) — API documentation a learner cannot fairly guess; per-instance caching is separately pinned in Edge cases.

### mid/15-class-decorators
- Deleted: strong-answer section (incl. the subtle "seal from an initializer or the metadata write breaks" hint — biggest hidden-trap removal in mid/).
- Trimmed: Requirement 2 — "(use `context.addInitializer` + `Object.defineProperty`, non-writable)" → "and the property must not be writable." (non-writable is tested; the two-API recipe was the solution).
- Kept: Statement's description of `ClassDecoratorContext` incl. `addInitializer` and its `this` binding — API docs, 50/50 → keep.

### mid/16-accessor-and-field-decorators
- Deleted: strong-answer section (return-shape delegation recipe, `(initial) => initial ?? value` literal answer).
- Kept under arbiter (noted): constraint "@clamp must go through `target.get`/`target.set` — don't reach around the auto-accessor's private storage" — HOW-flavored, but it pins a real constraint on the decorator shape and names only the documented stage-3 API surface. 50/50 → keep.
- Kept: Statement's decorator-API bullets (`ClassAccessorDecoratorResult`, field decorator returns initializer) — unguessable API docs.

### mid/17-mixins
- Deleted: strong-answer section (generic-function shape, constructor forwarding, spread-this tip).
- Kept: `Constructor` type in Requirement 1 — required export; the `any[]` allowance in Constraints is a genuine constraint carve-out.

### mid/18-generic-constraints
- Deleted: strong-answer section (Object.assign/spread recipe, constraint-minimalism advice).
- Kept: `@ts-expect-error` verification notes — they state what tests enforce, not how to pass.

### mid/19-factory-pattern-typed
- Deleted: strong-answer section (no-`default` exhaustiveness trick, Extract explanation, cast-boundary design).
- Kept under arbiter (noted): constraint "if erasing per-kind narrowing for storage needs a cast, confine it to one documented boundary (inside `register`)" — leans HOW, but it's a cast-budget constraint of the same kind as senior/01's; 50/50 → keep. Requirement 4's `ShapeFactory`/`Extract` signature kept — it's the required exported type surface.

### mid/20-builder-pattern-typed
- Deleted: strong-answer section (incl. the literal `if (limit !== undefined) query.limit = limit` answer).
- Kept: exactOptionalPropertyTypes constraint ("never assign undefined — omit the key") and `this`-return constraint — pinned contracts the tests enforce.

### senior/01-generic-collections
- Deleted: senior-answer section (5 bullets: Partial<Record> rationale, `Object.create(null)` prototype-pollution recipe, presence-check-before-copy, overload ordering + looser implementation signature, cast placement).
- Kept: `__proto__` own-property edge case (contract pin; the test exists — only the `Object.create(null)` recipe was removed); "at most one localized, commented cast per function" (constraint); Requirement 2's Partial-on-purpose explanation (pins the tested return type, learner couldn't guess `Partial<Record<K, T[]>>` was intended).
- Kept under arbiter (noted): edge-case phrasing "(`Object.hasOwn` is `false`)" — describes how the test observes the result, not an implementation technique.

### senior/02-utility-types
- Deleted: senior-answer section (6 bullets — the densest spoiler in the package: homomorphic mapped types, branch ordering (functions/Date/Map/Set before object), `(...args: never[]) => unknown` callable matcher, the `{} extends Pick<T, K>` optionality probe, distributed-union `RequireAtLeastOne` with `-?`, generic-function-boundary insight for `Exact`).
- Edited: Topics — removed "key remapping, homomorphic mapping" technique tokens.
- Kept: Requirement 5's exactOptionalPropertyTypes classification semantics ("required property typed `string | undefined` is required — classify by the `?` modifier") — pinned contract the type tests enforce, unguessable; all container rules in Requirements 1–2 (contract pins); edge list unchanged.

### senior/03-template-literal-routes
- Deleted: senior-answer section (6 bullets: split-on-first-`/` `infer` pattern, `:name?`-before-`:name` conditional ordering, homomorphic `Simplify` flattening, consume-then-skip bounded backtracking for middle optionals, decodeURIComponent-throws wrap, cast placement).
- Edited: Topics — removed "`infer`" token.
- Kept under arbiter (noted): constraint "no regexes derived at the type level — recursive template literal conditional types only" — names the technique family but is the exercise's genuine scoping constraint; 50/50 → keep. Also kept: greedy left-to-right optional matching, `{}`-for-no-params choice, malformed-`%ZZ` → null — all pinned contracts.

### senior/04-discriminated-unions
- Deleted: senior-answer section (6 bullets: named member types, nested-switch structure, exhaustiveness anchor, narrowed handler typing, predicate reuse, React referential-equality rationale).
- Kept: full 16-cell transition table, same-reference no-op semantics, `assertNever` requirement — all contract pins the tests enforce.

### senior/05-parse-dont-validate
- Deleted: senior-answer section (6 bullets: `Schema<infer T>` extraction, key-remapping split of required/optional keys in `object`'s return type, `?`-modifier + `Exclude<…, undefined>` recipe, path-prefixing pattern, composition design, runtime marker detection).
- Rewritten: Requirement 3 — removed the `OptionalSchema<T>` / "`optional: true` marker" design (tests import only `optional`, never the marker → technique, not contract); replaced with the neutral requirement that `object(...)` must be able to distinguish optional from required schemas.
- Kept: `Infer` exactness contract (optional(x) → real `?` properties per exactOptionalPropertyTypes) — pinned by test-d; all-issues-collected / never-throw / path-composition contracts.

### senior/06-typed-event-emitter
- Deleted: senior-answer section (6 bullets: single-cast storage accessor, identity registration entries for idempotent unsubscribe, snapshot-iteration + delete-before-invoke reentrancy design, dual-path waitFor cleanup wiring, TimeoutError subclassing note).
- Kept: every behavioral contract in Requirements/Edge cases (snapshot semantics, once-removed-before-invoke, `TimeoutError` exported subclass, listener-count restoration) — all directly tested; "confine cast to one documented boundary" constraint.

### senior/07-branded-types
- Deleted: senior-answer section (5 bullets: phantom readonly tag design, **`NoInfer` on `add`'s second parameter** — the key trick, rational-decomposition bigint rounding algorithm, error-subclass shape, Intl-derived digit count + bigint decimal building).
- Edited: Topics — removed "`NoInfer`" (not referenced by tests; pure technique token).
- Kept: "adding two different currencies must be a compile error (not a runtime check)" (pinned contract); "brand must not leak a runtime `__brand` property — compile-time fiction" (contract, runtime-testable); half-even tie examples and bigint-exactness constraints.

### senior/08-typed-compose
- Deleted: senior-answer section (5 bullets: overload-set inference structure, `MyAwaited` structural `{ then(onfulfilled: infer F) }` recipe incl. null/undefined passthrough ordering, `for…of await` runtime shape, any-sequestering, identity-case handling).
- Kept under arbiter (noted): constraint "may use variadic overloads or a recursive type; the inference bar … is what's graded, not the technique" — names technique options but is explicitly technique-agnostic grading guidance; 50/50 → keep. Also kept: "up to 8 functions with full inference" (pinned type-surface contract), `MyAwaited`-from-scratch ban on built-in `Awaited`, `null | undefined` passthrough case (mirrors a test case; without it the pinned behavior is unguessable).

## Totals

- Files touched: 28 of 28 READMEs.
- Lines: 362 deleted, 17 added (net −345).
- Sections deleted: 28 × "What a senior/strong answer looks like".
- Additional prunes: 12 technique fragments trimmed/rewritten in Requirements/Constraints/Topics (mid/02, 07, 09 ×3, 10, 11, 14, 15, senior/02, 03, 05, 07).
- Kept-under-arbiter (noted, 50/50 → keep): mid/16 target.get/set constraint; mid/19 cast-boundary constraint; senior/01 `Object.hasOwn`-observation edge case; senior/03 "recursive template literal conditional types only" constraint; senior/08 "overloads or recursive type" grading note.
