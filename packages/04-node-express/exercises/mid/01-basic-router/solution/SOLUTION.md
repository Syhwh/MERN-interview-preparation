# Solution notes — Basic Router

## Approach

One Express app, one `Map<string, Item>` living inside the `createApp` closure. Each
route is a thin handler; the only real logic is `validateItemInput`, which returns a
discriminated `{ ok: true, value } | { ok: false, message }` result. Routes branch on
`ok` and either send a 400 envelope or proceed — no `try/catch`, no thrown control flow
for the happy path.

`sendError(res, status, message)` centralizes the `{ error: { message, status } }`
envelope so every failure reads identically to a client.

## Key decisions & tradeoffs

- **Validation returns a result, doesn't throw.** A pure function that reports success
  or a message keeps routes linear and makes the validator unit-testable in isolation.
  Throwing would push happy-path logic into a `catch`.
- **`qty` defaults to 0.** The statement makes `qty` optional; picking a concrete
  default keeps the stored `Item` shape total (`qty: number`, never `undefined`), which
  is friendlier to every downstream consumer than an optional field.
- **PUT is a full replace, checked for existence first.** Checking `items.has(id)`
  before validating means a PUT to a missing id is an unambiguous 404 regardless of the
  body. Because it replaces, an omitted `qty` reverts to the default — that is the
  difference between PUT and a PATCH.
- **DELETE is idempotent.** `Map.delete` on a missing key is a no-op; the route ignores
  its boolean and always returns 204. The post-condition ("no item with this id") holds
  whether or not the row existed, which is exactly what idempotency means.
- **State in the closure, not module scope.** Every `createApp()` is isolated, so the
  test suite needs no reset dance and two apps can coexist.

## Complexity

- `get` / `post` / `put` / `delete`: O(1) on the `Map`.
- `GET /items`: O(n) to snapshot the values — unavoidable for a list.

## What interviewers probe next

- *"Why not 404 on a DELETE of a missing id?"* — DELETE is defined as idempotent; the
  client's goal ("ensure it's gone") is satisfied either way, so surfacing 404 leaks
  storage state and breaks safe retries.
- *"How would you add PATCH?"* — A separate route with a partial validator: only the
  provided keys change, and an empty body is a 400. PUT and PATCH have different
  contracts, so they get different handlers rather than a flag.
- *"Where does this break at scale / with a real DB?"* — The `Map` becomes a repository
  interface; validation stays at the edge. The route bodies barely change because they
  already depend on a small surface (`get`/`set`/`has`/`delete`).
- *"Malformed JSON body?"* — `express.json()` would reject it; here it surfaces via the
  default error handler. A production version adds a central error handler mapping the
  parser's `SyntaxError` to a 400 (that is the focus of the error-handling exercise).
