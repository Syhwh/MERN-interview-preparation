# Solution notes — URL Shortener

## Approach

Two units with a clean seam between them:

- **`createInMemoryStore()`** owns state and short-code generation. It is a `Map<code,
  ShortLink>` plus a monotonic counter. `save` encodes the counter as base62 and stores
  a fresh link; `get` is a pure read; `recordClick` increments and returns the updated
  link (or `undefined`).
- **`createApp(store)`** owns HTTP: parse, validate, translate store results into status
  codes and bodies. It never invents a code or touches a Map — it delegates to the
  injected store.

The dependency injection is the design point. Routes depend on the `LinkStore`
*interface*, so the same app runs against the in-memory store in tests and would run
against Redis in production with zero route changes. It also makes isolation trivial:
each test does `createApp(createInMemoryStore())`, so no two apps share links and there
is no module-level mutable state to reset between cases.

## Key decisions & tradeoffs

- **Counter-based base62 codes.** Collisions are impossible by construction — the
  counter never repeats — so there is no retry loop and no "is this taken?" lookup. The
  cost is that codes are sequential and therefore enumerable: someone can walk
  `4c92 → 4c93` and discover other links. For a public shortener where enumeration is a
  privacy concern, I'd switch to **random-with-retry**: generate N random base62
  characters, and on the (astronomically rare) `Map.has` hit, regenerate. That trades
  guaranteed-unique for unguessable, and adds a bounded retry loop. The store interface
  doesn't change — only the body of `save` — which is exactly why code generation lives
  behind the store boundary.
- **The store owns code generation, not the route.** Uniqueness is a property of the
  state (the counter / the taken set), and that state lives in the store. Generating
  codes in the route would mean the route has to know about collisions — a leak of a
  storage concern into HTTP.
- **`recordClick` returns the updated link** so the redirect route reads the URL and
  bumps the counter in one call, instead of a get-then-write race. In-memory it's
  trivially atomic; against a real DB this maps to an atomic `UPDATE … RETURNING`.
- **One `sendError` helper** builds every error body, so every failure — validation,
  unknown code, unknown route, malformed JSON — shares one JSON shape. Clients never get
  an HTML error page or an unshaped 500.
- **`shortUrl` is derived from the request** (`req.protocol` + `Host` header) rather than
  hard-coded, so the same service returns correct links behind localhost, a staging
  host, or a custom domain. Behind a proxy you'd enable `trust proxy` so `req.protocol`
  reflects the original scheme.

## Complexity

Every operation is O(1): `Map` get/set for storage, base62 encoding is O(digits) on a
small integer. No scans, no copies of the link set. The only per-request cost is zod
parsing the (tiny) request body. This is a service whose complexity budget is spent on
boundaries and error semantics, not algorithms.

## What interviewers probe next

- *"How do you stop code enumeration?"* — Switch `save` to random base62 with a bounded
  retry against `Map.has`, or use a hashid-style reversible encoding with a secret. The
  boundary means it's a one-function change.
- *"Two app instances behind a load balancer would generate the same counter codes —
  now what?"* — The in-memory counter is per-process; a shared store (Redis `INCR`, a DB
  sequence) centralizes it. That's the real reason the counter belongs to the store
  abstraction and not a module global — you replace one implementation.
- *"Why 302 and not 301?"* — 301 is cacheable and permanent, so browsers and proxies
  stop hitting your service, and your click counter goes silent. 302 (or 307) keeps every
  visit flowing through the service so analytics stay accurate; the tradeoff is you serve
  every redirect yourself.
- *"What happens under a malformed body or an unknown route?"* — Both are caught: the
  JSON parse error is translated to a 400 by the error middleware, and the catch-all
  route returns a 404 on the same error shape. The failure path is total, not an
  afterthought.
