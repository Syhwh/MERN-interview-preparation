# 01 — URL Shortener

**Difficulty**: Mid-Senior · **Time box**: 45–60 min · **Topics**: Express 5, zod validation, dependency injection, error semantics, HTTP redirects

## Statement

You are building the backend slice of a link-shortening service — the kind that turns
`https://example.com/a/very/long/path` into `https://sho.rt/4c92`. It is a compact
service, but the interesting parts are the same ones that bite in production: input
validation at the edge, collision-free code generation, correct HTTP redirect
semantics, and an error path that returns JSON instead of a stack trace.

Design the service so the persistence and code-generation concern is **injected**, not
baked into the routes: `createApp(store)` takes a `LinkStore`, and `createInMemoryStore()`
is the reference implementation. That seam is what lets each test boot a fresh, isolated
store and what would later let you swap in Redis or Postgres without touching a route.

The store owns short-code generation, because it owns the state that makes a code
collision-free. Pick a strategy and document it — a base62-encoded counter (collisions
impossible by construction) or random-with-retry against the set of taken codes are both
defensible; say which you chose and why.

> **Stub note**: `createInMemoryStore()` and `createApp()` both throw
> `Not implemented`, so every test starts red until you implement them.

## Requirements

1. `createInMemoryStore(): LinkStore` — an in-memory store exposing:
   - `save(url)` → persists `url` under a freshly generated, collision-free `code` and
     returns the `ShortLink` (`{ code, url, clicks: 0, createdAt }`, `createdAt` ISO-8601).
   - `get(code)` → the `ShortLink` or `undefined`, without mutating it.
   - `recordClick(code)` → increments the click counter and returns the updated link,
     or `undefined` for an unknown code.
2. `createApp(store: LinkStore): Express` — an Express 5 app with JSON body parsing.
3. `POST /shorten` with body `{ url }` — validate with **zod** that `url` is a
   well-formed **http(s)** URL. On success, `201` with `{ code, shortUrl }` where
   `shortUrl` is an absolute URL ending in `/<code>` (derive host + protocol from the
   request). On failure, `400` with `{ error, issues }` where `issues` carries the zod
   paths and messages.
4. `GET /:code` — `302` redirect to the original URL (via the `Location` header) and
   increment that code's click counter. Unknown code → `404` JSON.
5. `GET /api/:code/stats` — `200` with `{ code, url, clicks, createdAt }`, or `404` JSON
   for an unknown code. Reading stats must **not** count as a click.
6. A malformed JSON request body is a `400` JSON error, never an unhandled crash.

## Edge cases you must handle

- A non-URL string (`"not a url"`) → `400` with issues naming the `url` path.
- A well-formed but non-http(s) URL (`ftp://…`) → `400`.
- A missing `url` field → `400`.
- Redirecting an unknown code → `404` JSON (not a redirect, not a crash).
- Stats for an unknown code → `404` JSON.
- Stats on a never-clicked code report `clicks: 0`; an unknown-code redirect never
  bumps a counter.
- A truncated / malformed JSON body → `400`, not a `500` or a hang.

## Constraints

- Only the provided deps: `express` 5, `zod` v3. No other libraries.
- Strict TypeScript (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`): stub and
  solution must typecheck with no `any` / `@ts-ignore`.
- The store is injected into `createApp` — no module-level mutable state, so two apps in
  one process never share links.
- Code generation lives in the store and must be collision-free; document the strategy.

## Example

```ts
const app = createApp(createInMemoryStore())

// POST /shorten { url: 'https://example.com/path' }
//   → 201 { code: '4c92', shortUrl: 'http://localhost:3000/4c92' }

// GET /4c92
//   → 302, Location: https://example.com/path   (clicks: 0 → 1)

// GET /api/4c92/stats
//   → 200 { code: '4c92', url: 'https://example.com/path', clicks: 1, createdAt: '…' }
```

## What a strong answer looks like

- The store is a real boundary: routes never generate codes or reach into a Map, so the
  in-memory store could be swapped for a database without a route change.
- Code generation is justified as collision-free — a counter makes collisions
  impossible; random-with-retry names the retry and the taken-set. Either is fine; hand-
  waving "it's probably unique" is not.
- Validation happens once, at the edge, through a zod schema; the `400` surfaces the zod
  issues in a stable shape instead of leaking zod's internal error format.
- Every failure path returns JSON on a consistent error shape — including the framework
  edges (unknown route, malformed body) — so a client never has to parse an HTML error
  page.
- Redirect semantics are correct: `302` with a `Location` header, and the click counter
  moves on redirect but not on a stats read.

## Run

- `pnpm vitest run packages/07-capstones/exercises/mid/01-url-shortener` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/07-capstones/exercises/mid/01-url-shortener` verifies the reference.
