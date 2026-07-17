export type Role = 'admin' | 'editor' | 'viewer'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  passwordHash: string
}

/**
 * Return a new user with `patch` applied over `u`. Spreading `patch` last lets its
 * present keys win; absent keys fall through to `u`. `u` itself is never mutated.
 */
export function updateUser(u: User, patch: Partial<User>): User {
  return { ...u, ...patch }
}

/**
 * Return the user without its `passwordHash`. Destructuring the secret out and
 * spreading the rest gives a value whose type is exactly `Omit<User, 'passwordHash'>`.
 */
export function publicUser(u: User): Omit<User, 'passwordHash'> {
  const { passwordHash: _passwordHash, ...rest } = u
  return rest
}

/**
 * Return just the identifying fields — `Pick` names the shape once, at the boundary.
 */
export function summary(u: User): Pick<User, 'id' | 'name'> {
  return { id: u.id, name: u.name }
}

/**
 * `Record<Role, string[]>` requires an entry for every role — leave one out and the
 * value stops type-checking, so the map can never drift out of sync with `Role`.
 */
export type PermissionsByRole = Record<Role, string[]>
