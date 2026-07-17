# Solution notes — Typed Compose

## Approach

Four deliverables, two of them pure type-level.

**`pipe` / `flow`** use **overload sets**, one per arity up to 8 functions. Each
overload introduces a fresh type variable per link (`A → B → C → …`) and constrains
each function as `(prev) => next`, so the compiler unifies the chain and rejects a
mismatched link *at the call site* with a precise error — not a downstream `unknown`.
`pipe` is data-first (`pipe(value, ...fns)`), so `A` is the value; `flow` is
point-free and returns a function, so its first link is variadic (`A extends unknown[]`)
to preserve the composed function's full parameter list. The runtime is trivial —
`pipe` is a `reduce`, `flow` returns a closure that folds left — and the identity/empty
cases are handled at both levels: `pipe(x)` returns `x`, `flow()` is `<T>(v: T) => T`.

The one concession: the **implementation signatures** use `any` in the variadic
function array (`Array<(input: any) => any>`). This is required because an overload
parameter like `(a: A) => B` is not assignable to a `unknown`-typed slot (parameter
contravariance), and it is invisible to callers — every *public* overload and every
*inferred result* is `any`-free.

**`MyAwaited<T>`** is the recursive unwrap, written without the built-in `Awaited`:

```ts
type MyAwaited<T> = T extends null | undefined
  ? T
  : T extends { then(onfulfilled: infer F, ...rest: never[]): unknown }
    ? F extends (value: infer V, ...rest: never[]) => unknown
      ? MyAwaited<V>
      : never
    : T
```

It reads like the spec: `null`/`undefined` pass through (a `Promise<null>` narrows
correctly on the value side, but a bare `null` short-circuits); anything structurally
thenable has its `then`'s first callback matched, `V` is the resolved value, and we
**recurse** on `V` to peel nested promises; everything else is returned unchanged.
`...rest: never[]` lets it match `then` signatures with extra parameters (the real
`Promise.then` has two) without caring about them.

**`pipeAsync`** overloads thread `MyAwaited` through the chain: step *k+1* receives
`MyAwaited<returnOf(step k)>`, so a step may return a value **or** a promise and the
next step always sees the awaited type. The result is `Promise<MyAwaited<Last>>`. The
runtime is a plain `for … of` loop with `await` on each step — sequential by contract,
so ordering holds even when an earlier step is slower, and a rejection short-circuits
the remaining steps naturally.

## Key decisions & tradeoffs

- **Overloads vs. a single recursive variadic type**: a recursive
  `Pipe<Fns extends Fn[]>` type is more elegant and unbounded, but error messages
  degrade to "not assignable to `never`" and inference gets fragile past a few links.
  Fixed overloads to 8 give crisp, localized errors — the pragmatic choice most
  shipped libraries (RxJS, fp-ts, Redux) make. Say the tradeoff out loud.
- **`any` in the impl signature, never in the surface**: the alternative is casting
  inside the body (`(fns as Array<...>).reduce(...)`), which just relocates the same
  unsoundness. One documented `any` at the plumbing layer is cleaner than scattered
  casts, and the overloads keep callers fully type-safe.
- **`MyAwaited` structural match vs. `T extends Promise<infer U>`**: matching
  `Promise<infer U>` misses custom thenables (and PromiseLike edge cases). The
  `{ then(...) }` structural form is what makes `MyAwaited` match the classic
  type-challenge suite, including thenables with odd `then` signatures.
- **`pipeAsync` awaits the initial value too**: so `pipeAsync(Promise.resolve(x), …)`
  works and the first step sees `MyAwaited<A>`, keeping the chain uniform.

## Complexity

- `pipe`/`flow`/`pipeAsync` runtime: O(n) in the number of functions; `flow` builds
  one closure. No copies beyond the fold accumulator.
- Type-level: overload resolution is O(1) per call (fixed arity); `MyAwaited`
  recursion depth equals the promise nesting depth.

## What interviewers probe next

- *"Why cap at 8? How would you go unbounded?"* — Switch to a recursive tuple type
  that folds over `Fns`. Doable, but you trade error quality and inference stability;
  worth showing you know both and chose overloads deliberately.
- *"Does `MyAwaited` handle `Promise<null>` vs `null`?"* — Yes: `Promise<null>` is
  thenable, so it unwraps to `null` via the value branch; a bare `null` hits the
  first branch and passes through. The `null | undefined` guard is about the latter.
- *"Why not `Promise.all` in `pipeAsync`?"* — Steps are dependent (each consumes the
  previous output), so they're inherently sequential; `Promise.all` is for
  independent work. Conflating them is a classic async red flag.
- *"What about `pipeAsync` cancellation?"* — Thread an `AbortSignal` through the
  options and check `signal.aborted` between steps (or race each step against the
  signal). The `for … of` loop makes that a one-line insertion.
