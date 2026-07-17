# 03 — Using Utility Types

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: `Partial`, `Omit`, `Pick`, `Record`, immutable updates

## Statement

TypeScript ships a toolbox of type transformations so you don't hand-write the same
derived shapes over and over. Given a `User` model, implement a small set of helpers
whose signatures are expressed entirely with built-in utility types — and one type
alias for a role→permissions map.

```ts
type Role = 'admin' | 'editor' | 'viewer'
interface User {
  id: number
  name: string
  email: string
  role: Role
  passwordHash: string
}

function updateUser(u: User, patch: Partial<User>): User
function publicUser(u: User): Omit<User, 'passwordHash'>
function summary(u: User): Pick<User, 'id' | 'name'>
type PermissionsByRole = Record<Role, string[]>
```

`Role` and `User` are given. Implement the three functions and the
`PermissionsByRole` type.

## Requirements

1. **`updateUser`** returns a **new** `User` with `patch` applied over `u`. Present
   keys in `patch` win; absent keys keep `u`'s value. `u` is never mutated.
2. **`publicUser`** returns the user without `passwordHash`. Its return type is
   `Omit<User, 'passwordHash'>`, and the field is genuinely absent at runtime.
3. **`summary`** returns `{ id, name }` typed as `Pick<User, 'id' | 'name'>`.
4. **`PermissionsByRole`** is `Record<Role, string[]>` — a map that must have an entry
   for every role.

## Edge cases you must handle

- `updateUser(u, {})` returns an equal but fresh object (not the same reference)
- `updateUser` never mutates its first argument
- `publicUser`'s result has no `passwordHash` key at all (`'passwordHash' in result`
  is `false`)

## Constraints

- No external libraries. Strict TS must pass.
- Express the signatures with the built-in utility types shown — don't re-declare the
  derived shapes by hand.
- Immutable update: build a new object, never assign back into `u`.

## Example

```ts
const u = { id: 1, name: 'Ada', email: 'a@x.io', role: 'admin', passwordHash: 'h' }
updateUser(u, { role: 'editor' }) // { ...u, role: 'editor' }
publicUser(u) // { id, name, email, role } — no passwordHash
summary(u) // { id: 1, name: 'Ada' }
```

## What a strong answer looks like

- Uses object spread for the immutable update and can explain why the return type
  stays `User` (present-key override, absent-key fallthrough)
- Reaches for `Omit`/`Pick`/`Partial`/`Record` instead of re-typing shapes, so the
  helpers stay correct automatically when `User` gains a field
- Knows `publicUser` must actually drop the key at runtime, not just narrow the type —
  destructure-and-rest, not a cast
- Understands `Record<Role, T>` is exhaustive by construction: omit a role and it stops
  compiling, which is the safety you want for a permissions table

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/03-using-utility-types`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/03-using-utility-types`
