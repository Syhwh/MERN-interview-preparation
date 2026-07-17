# Solution notes — Using Utility Types

## Approach

- **`updateUser`** — `{ ...u, ...patch }`. Spread order matters: `patch` last, so its
  present keys override. Keys absent from `patch` never appear in the spread, so `u`'s
  values fall through. The result type is `User` because every required field is
  guaranteed by `u`.
- **`publicUser`** — `const { passwordHash: _passwordHash, ...rest } = u; return rest`.
  The rest object's type is structurally `Omit<User, 'passwordHash'>`, and the secret
  is genuinely gone at runtime — not merely hidden by the type.
- **`summary`** — build `{ id, name }` explicitly; the annotation `Pick<User, 'id' |
  'name'>` pins the shape.
- **`PermissionsByRole`** — `Record<Role, string[]>`.

## Key decisions & tradeoffs

- **Spread over `Object.assign(u, patch)`** — `Object.assign` with `u` as target would
  mutate the input. Spreading into a fresh literal keeps the update pure, which is the
  contract callers rely on when they hold the old value.
- **Destructure-and-rest over casting** — `u as Omit<User, 'passwordHash'>` would keep
  `passwordHash` in memory and just lie about the type; a leaked hash is exactly the
  bug this function exists to prevent. Removing the key at runtime is the point.
- **Utility types over hand-written shapes** — writing `{ id: number; name: string }`
  instead of `Pick<User, 'id' | 'name'>` duplicates knowledge; the moment `User.name`
  becomes `string | null`, the hand-written version silently disagrees. The derived
  type tracks the source.

## Complexity

- All three functions are O(k) in the number of keys — a single spread/destructure.

## What interviewers probe next

- *"Why does `{ ...u, ...patch }` still type as `User`?"* — `u` supplies every required
  field; `patch`'s keys are optional overrides. The spread result keeps the required
  types, so it satisfies `User`.
- *"Is a cast to `Omit<User, 'passwordHash'>` equivalent to destructuring?"* — No. A
  cast changes only the type; the property (and its value) is still there at runtime.
  Serialization or a later spread would leak it. Destructuring removes it for real.
- *"What happens to `PermissionsByRole` if you add a role?"* — `Record` makes it
  exhaustive: every implementation of the map must add the new role's entry or it won't
  compile — the drift shows up immediately.
