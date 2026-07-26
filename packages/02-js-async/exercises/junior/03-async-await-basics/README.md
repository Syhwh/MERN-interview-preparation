# 03 — Async / Await Basics

**Difficulty**: junior · **Time box**: 20 min · **Topics**: async/await, promises, unwrapping, sequential awaits

## Statement

`async`/`await` is syntax over the promises you built in exercises 01–02. Two rules carry
almost everything:

1. An `async` function **always returns a promise** — even if its body returns a plain,
   synchronous value.
2. `await` **unwraps** a promise: it pauses the function until the promise settles, then
   gives you the value (or throws the rejection).

You are given injected `fetch`-style functions (they return promises). Use `await` to work
with their results.

Implement three functions:

- `loadUserName(fetchUser)` — await the user object and return its `name`.
- `loadUserCity(fetchUser, fetchAddress)` — await the user, then await the address for
  that user's id, and return the `city` (this is the chain from exercise 02, rewritten
  with `await`).
- `alwaysAsync(value)` — return `value`, demonstrating that an async function hands back a
  promise regardless.

## Signatures

```js
loadUserName(fetchUser: () => Promise<{ id, name }>): Promise<string>
loadUserCity(fetchUser: () => Promise<{ id }>, fetchAddress: (id) => Promise<{ city }>): Promise<string>
alwaysAsync(value: T): Promise<Awaited<T>>
```

## Requirements

1. `loadUserName` awaits `fetchUser()` and returns the `name` field of the result.
2. `loadUserName` returns a **promise** (it is `async`), not the raw user object. If the
   fetch rejects, `loadUserName` rejects with the same error.
3. `loadUserCity` awaits the user first, then calls `fetchAddress(user.id)` and awaits it,
   then returns `address.city`. The two awaits happen **in sequence** — the address fetch
   starts only after the user resolves.
4. `alwaysAsync(value)` returns a promise that resolves to `value`. Even for a plain value
   like `42`, the return value is a promise (has a `.then`).
5. Rejections propagate unchanged: a rejected user fetch prevents the address fetch; a
   rejected address fetch rejects `loadUserCity`; and a rejected promise passed to
   `alwaysAsync` stays rejected with the same reason.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use `async`/`await` — this exercise is specifically about that syntax.
- Do not call `fetchAddress` before the user has resolved — await the user first.

## Example

```js
const fetchUser = () => Promise.resolve({ id: 7, name: 'Ada' })
await loadUserName(fetchUser) // "Ada"

const fetchAddress = (id) => Promise.resolve({ city: 'Oslo' })
await loadUserCity(fetchUser, fetchAddress) // "Oslo"  (fetchAddress got id 7)

const r = alwaysAsync(42)
typeof r.then // "function"  — it's a promise, not the number 42
await r // 42
```

## What NOT to do

- Do **not** return `fetchUser()` directly and call it the name — you must `await` it and
  reach into `.name`.
- Do **not** run the two `loadUserCity` awaits in parallel or fire `fetchAddress` before
  the user resolves — you need `user.id`, so the second await depends on the first.
- Do **not** think `alwaysAsync` needs `new Promise(...)` or `Promise.resolve(...)` — an
  `async` function already wraps its return value. `return value` is enough.
- Do **not** forget that `await` inside a `try` is how you'd catch a rejection — here, let
  the rejection propagate (the function rejects automatically).

## Feeds

**Feeds**: mid/03-series-vs-parallel — decides when awaits should be sequential vs run at
once with `Promise.all`.

## Hints

<details>
<summary>Hint 1 — await gives you the value</summary>

`const user = await fetchUser()` pauses until the promise resolves, then `user` is the
resolved object. From there it is ordinary property access: `return user.name`.
</details>

<details>
<summary>Hint 2 — two awaits, in order</summary>

The second fetch needs data from the first, so they cannot overlap:
`const user = await fetchUser(); const address = await fetchAddress(user.id);`. Each
`await` is a checkpoint the function waits at before moving on.
</details>

<details>
<summary>Hint 3 — async wraps the return value for you</summary>

Inside an `async` function, `return value` produces a promise that resolves to `value`.
If `value` is itself a promise, the async machinery awaits it, so the caller sees the
inner value — never a promise-of-a-promise. So `alwaysAsync` is a one-liner: `return value`.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/03-async-await-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/03-async-await-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
