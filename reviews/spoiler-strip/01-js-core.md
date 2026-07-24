# Spoiler-strip report — packages/01-js-core (Job 1)

Scope: all 38 exercise READMEs (mid/ 28, senior/ 10). Verified every file; the bulk
"What a senior/strong answer looks like" deletions from the interrupted pass were
confirmed on disk (grep for the heading returns zero hits), then targeted per-file
prunes were completed. No file outside `exercises/*/README.md` was touched.

Legend: **[S]** = spoiler section deleted by the previous pass (verified gone).
**[P]** = lines pruned this pass (compact quotes). **[K]** = kept under the arbiter
rule, with why. Files with only [S] needed no further pruning.

## mid/

- **01-array-transforms** — [S]. [P] edge bullet "`countBy` keys that collide with
  `Object.prototype` … a role is `'constructor'` or `'__proto__'`"; pinned-list trim
  "including `'constructor'`, `'toString'`, and `'__proto__'`" → "any string is a legal
  key". [K] NULLS-LAST-both-directions `sortByKey` pin (explicitly unguessable contract);
  maxBy NaN-never-wins pin.
- **02-object-utils** — [S]. [P] "`'__proto__.constructor'` must not climb out of the
  input" (×2); whole bullet "A source object may carry an own `__proto__` key (any
  `JSON.parse`'d request body can)…"; pinned "An own `__proto__` key in the input is
  copied as ordinary inert data, never as a prototype". [K] "prototype is
  `Object.prototype`" result pin and own-ness/enumerability `getPath` pin (contract,
  not technique).
- **03-string-toolkit** — [S]. [P] "(`Object.hasOwn`), *not* the `in` operator"
  (technique naming → "own-ness"); "rather than dumping `\"function Object() …\"`";
  "An own `__proto__` key is an ordinary variable. A null-prototype `vars` object
  works."; "Replacement text is inserted literally — `$&`, `$1`, `$$` are not expanded."
  (names the `.replace` special-pattern trap). [K] single-pass substitution pin
  (genuinely ambiguous contract); `{{constructor}}`/`{{toString}}` → `''` example (kept
  as illustration of the stated own-ness contract — 50/50).
- **04-closures-and-factories** — [S] only. [K] `once` "exactly one attempt" /
  throw-not-retried / reentrancy pins — real design decisions, unguessable.
- **05-currying-partial** — [S] only. [K] `fn.length` arity pin (spec, not spoiler).
- **06-flatten-and-count** — [S] only. [K] "100k+ elements must flatten without
  'Maximum call stack size exceeded'" — observable perf contract, phrased without
  naming the spread-limit trap; cycle-throws pin (explicit keep list).
- **07-number-and-math** — [S] only. [K] `roundTo` half-toward-+Infinity and 1.005
  IEEE-754 pins (contract the tests assert).
- **08-date-utils** — [S] only.
- **09-functional-helpers** — [S]. [P] "(membership is checked with `Map.has`, not
  truthiness)" — technique naming; the falsy/undefined-caching contract stays.
  [K] two-stage call model + traces (deliberate teaching material, commit 4b13367).
- **10-recursion-basics** — [S] only. [K] "fib: reuse previously calculated values"
  heading + mental-model traces (same deliberate docs commit; observable-behavior
  framing, 50/50 → keep).
- **11-classes-basics** — [S] only. [K] private-field non-leak pin (`{...account}` is
  `{}` etc.) — contract of req 6.
- **12-inheritance-and-super** — [S] only.
- **13-map-usage** — [S] only. [K] "a plain-object accumulator would seed `constructor`
  with the inherited value" rationale — the requirement already mandates returning a
  `Map`, so no technique is left to discover; it is why-Map pedagogy (50/50 → keep).
- **14-set-operations** — [S] only. [K] "no `Array.prototype.includes` in a loop" —
  genuine O(1)-membership constraint.
- **15-weakmap-weakset** — [S] only. WeakMap/WeakSet naming is the exercise itself.
- **16-iterators-and-symbols** — [S] only. [K] "a generator method is the idiomatic way
  and is allowed" — permission, like senior/03's Reflect.construct.
- **17-generators-basics** — [S] only. `function*`/`yield` constraint is the assignment.
- **18-linked-list** — [S] only. [K] "relink in place — no rebuilding from an array"
  (genuine constraint).
- **19-stack-queue** — [S]. [P] "Use two stacks or a moving head index." (named
  technique recipe); constraint trim "— keep an auxiliary structure so `getMin` is O(1)"
  → "`getMin` must be O(1)". [K] "do **not** use `array.shift()` naively (that's O(n))"
  — kept as a ban-style constraint (same class as "no JSON.stringify"), and the 200k-ops
  timing pin (observable perf contract).
- **20-lru-cache** — [S]. [P] statement recipe "The elegant trick … a `Map` already
  remembers insertion order, so you can track recency by deleting and re-inserting a
  key, and evict by dropping the *first* key — all O(1)." (the delete+re-set recipe);
  constraint trim "and use its insertion order for recency". [K] "Back it with a `Map` —
  no manual timestamps, no scanning" (stated constraint); has-does-not-refresh pin.
- **21-memoize-basic** — [S]. [P] "— a naive `.join(' ')` conflates them."; "Reach for a
  `Map`."; "— a `Map`, not a per-call scan" → "no per-call scan". [K] argument-boundary
  no-collision pin, `>= ttlMs` staleness pin, NaN-equals-NaN keying (explicit keep list),
  O(1)-ish constraint.
- **22-redux-store-basic** — [S] only. [K] snapshot-subscribers and identity-preservation
  pins — Redux contract, unguessable without stating.
- **23-signals-basic** — [S]. [P] "The classic implementation keeps a 'current observer'
  reference — while an observer's function runs, every `.get()` it touches subscribes
  that observer." (hands over the tracking algorithm); constraint trim "via a
  current-observer reference". [K] req 1's behavioral phrasing of automatic tracking
  (observable semantics, not recipe).
- **24-recursion-counting** — no diff vs HEAD: this README never contained a spoiler
  section (earlier `M` status was stat-only). Verified clean; nothing to prune.
- **25-recursion-factorial** — [S] only. [K] trampoline/thunk/accumulator naming — the
  named techniques ARE the assignment ("three ways"), like senior/03's constraint.
- **26-recursion-number-printing** — [S] only. [K] thousand-groups decomposition —
  stated structural requirement of the exercise.
- **27-recursion-array-sum** — [S] only. [K] trampoline/chunked-recursion naming in
  `sumSafe` — the technique is the explicit subject of the exercise.
- **28-recursion-nested-walk** — [S] only. [K] "no manual worklist/stack loop" —
  genuine constraint.

## senior/

- **01-memoize** — [S] only. [K] `>= ttlMs` staleness, NaN-equals-NaN keying,
  registered-symbol collapsing, `('a','b')` vs `('a,b')` pins (all on the explicit keep
  list — stated as contract, no technique named); "no `JSON.stringify` of arguments" and
  "must not leak memory after objects are unreachable" constraints; Topics line
  "Map/WeakMap" kept — broad study metadata, 50/50 → keep.
- **02-bind-call-apply** — [S]. [P] "— invocation of the target must go through the
  temporary-property technique" (names the core discovery). [K] the `Reflect.construct`
  allowance (constraint clarification, parallel to senior/03); "`myBind` may use `myCall`
  internally" (permission, 50/50 → keep); receiver byte-identical / no-leftover-even-on-
  throw edge pins (observable no-side-effects contract).
- **03-new-and-prototypes** — [S] only. [K] "must use `Reflect.construct`" — stated
  constraint per instructions; "`Child.prototype = new Parent()` is the classic bug"
  — rationale for a genuine ban-constraint.
- **04-deep-equal** — [S]. [P] "(check presence with `in`, not just values)" — technique
  naming; hole ≠ `undefined` contract stays. [K] "JSON.stringify comparison is
  disqualifying" (constraint), "tracker must never retain compared objects" (contract-
  phrased, keeps WeakMap unnamed), O(n)/O(k²) complexity notes, full pinned edge list
  (Map-keys-by-identity, prototype gate, etc. — unguessable contract).
- **05-deep-clone** — [S] only. [K] Topics "WeakMap" kept (metadata, 50/50); "one visit
  per node / no exponential re-cloning" complexity constraint; cycle/shared-ref identity
  pins (contract).
- **06-lazy-iterables** — [S] only. [K] "build the stages yourself with **generators**"
  — Topics already name generators and the no-native-helpers ban is genuine (50/50 →
  keep); `return()` propagation and string-non-explosion pins (unguessable contract).
- **07-microtask-batcher** — [S]. [P] statement recipe "the first `add()` of a tick
  schedules processing with `queueMicrotask` (or `Promise.resolve().then`), so
  everything added before the stack unwinds joins the batch" — the scheduling algorithm;
  kept the microtask-boundary framing + setTimeout ban. [K] constraint "(`queueMicrotask`
  or `Promise.resolve().then`)" — allowed-tools clarification of the no-timers ban;
  next-batch-while-in-flight and flush-exactly-once pins (contract).
- **08-array-toolkit** — [S] only. [K] "no `Array.prototype.flat` (that's the point)"
  (constraint); throws-before-consuming-the-iterable pin (unguessable contract).
- **09-redux-store** — [S] only (previous pass also removed its recipe lines; verified
  nothing prescriptive remains). [K] onion-order and re-entrant-dispatch descriptions —
  they define the middleware contract itself, not an implementation.
- **10-signals** — [S] + previous pass removed the three-state push→pull algorithm
  recipe (verified gone). [P] this pass: Topics "dirty-flag propagation" (algorithm
  name); statement "pull-based, glitch-free" → "glitch-free"; constraint "pull-based
  and lazy" → "lazy — never eagerly recomputed on write". [K] glitch-free diamond,
  batch-coalescing, cleanup-order, dynamic-deps, untracked pins — the observable
  contract the task says to keep; "a naive push re-runs the effect twice" statement
  motivation (defines what a glitch is; problem framing, not recipe).

## Totals

`git diff --stat packages/01-js-core/exercises`:
**37 files changed, 76 insertions(+), 664 deletions(-)** → net **−588 lines**
(38th file, mid/24, verified identical to HEAD — nothing to strip).
Previous pass accounted for 628 deletions (spoiler sections); this pass added ~36
further deletions across 13 files (senior/02, 04, 07, 10; mid/01, 02, 03, 09, 19, 20,
21, 23) with ~29 insertions from re-wrapped/reworded lines.

Biggest removals this pass: mid/20 LRU delete+re-set recipe, mid/23 current-observer
tracking recipe, senior/07 microtask scheduling recipe.
