# 05 — Environment Config Loader

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: config validation, type coercion, fail-fast, error aggregation

## Statement

Reading `process.env` scattered through a codebase is how services boot with a string
where a number belongs, or crash at 2am because one required variable was never set.
Centralize it: one pure function that turns the raw environment into a **fully-typed,
validated** config object, applying defaults, coercing types, and — crucially —
reporting **every** problem at once so a bad deploy is fixed in one pass, not ten.

```ts
loadConfig(env: Record<string, string | undefined>): AppConfig
```

It's a pure function (no `process.env` inside, no server) — you pass the environment in,
which makes it trivially testable.

```ts
interface AppConfig {
  port: number
  nodeEnv: 'development' | 'production' | 'test'
  logLevel: 'debug' | 'info' | 'warn' | 'error'
  databaseUrl: string
  featureFlag: boolean
}
```

## Requirements

1. **Defaults** (applied when the var is absent or an empty string):
   - `PORT` → `3000` (as a **number**)
   - `NODE_ENV` → `'development'`
   - `LOG_LEVEL` → `'info'`
   - `FEATURE_FLAG` → `false`
2. **Required** — `DATABASE_URL` must be present and non-empty (whitespace-only counts as
   missing).
3. **Coercion & validation**:
   - `PORT` → a valid TCP port integer (`1..65535`); anything else is invalid.
   - `NODE_ENV` → one of `development | production | test`.
   - `LOG_LEVEL` → one of `debug | info | warn | error`.
   - `FEATURE_FLAG` → exactly the string `'true'` or `'false'` → boolean.
4. **Aggregate errors** — on any invalid or missing variable, throw a **`ConfigError`**
   whose `issues: string[]` lists **all** problems found (one pass), and whose `message`
   includes them. Do **not** throw on the first problem.
5. On success, return the typed `AppConfig` — no `undefined` fields, `port` is a number,
   `featureFlag` is a boolean.

## Edge cases you must handle

- All defaults applied when only `DATABASE_URL` is set
- Missing `DATABASE_URL` → `ConfigError`
- Invalid `PORT` (`'abc'`, `'0'`, `'70000'`, `'3.5'`, `'-1'`) → `ConfigError`
- Unknown `NODE_ENV` / `LOG_LEVEL` → `ConfigError`
- `FEATURE_FLAG` that isn't `'true'`/`'false'` → `ConfigError`
- Blank/whitespace `DATABASE_URL` → treated as missing
- Empty-string optional var → treated as absent (default applies)
- **Multiple** problems at once → a single `ConfigError` listing every one of them

## Constraints

- Pure function: no `process.env` access, no I/O, no server. The env is a parameter.
- Collect all issues before throwing — never fail-fast on the first bad var.
- `ConfigError` is an `Error` subclass exposing `issues: readonly string[]`.
- The returned object is fully typed — no `any`, no `undefined` leaking into `AppConfig`.

## Example

```ts
loadConfig({ DATABASE_URL: 'postgres://localhost/app' })
// → { port: 3000, nodeEnv: 'development', logLevel: 'info',
//     databaseUrl: 'postgres://localhost/app', featureFlag: false }

loadConfig({ PORT: '8080', DATABASE_URL: 'x', FEATURE_FLAG: 'true' })
// → { port: 8080, ..., featureFlag: true }

loadConfig({ PORT: 'nope', NODE_ENV: 'staging' })
// throws ConfigError, issues:
//   [ 'PORT must be an integer between 1 and 65535 (got "nope")',
//     'NODE_ENV must be one of development, production, test (got "staging")',
//     'DATABASE_URL is required' ]
```

## What a strong answer looks like

- **Collect-then-throw**: every variable is checked, problems accumulate in an array, and
  a single `ConfigError` surfaces them all — the operator fixes the whole env in one edit.
- Clear, actionable messages naming the variable, the constraint, and the offending value.
- A real `Error` subclass with a structured `issues` field, not a thrown string or a bare
  `Error('bad config')`.
- Precise coercion: `PORT` is range-checked (not just `Number(x)`), `FEATURE_FLAG` accepts
  only the two exact strings (no truthy-ish `'1'`/`'yes'` guessing), empty string treated
  as absent so defaults still apply.
- Pure and injectable — env passed in, so tests never touch global `process.env`.
- The union-typed result honest to the types (`nodeEnv`/`logLevel` narrowed by validation,
  no `any` at the boundary).

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/05-env-config` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/05-env-config` verifies the reference.
