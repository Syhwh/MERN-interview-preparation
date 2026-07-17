export type Role = 'admin' | 'editor' | 'viewer'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  passwordHash: string
}

/**
 * Return a new user with `patch` applied over `u`. Never mutates `u`.
 */
export function updateUser(u: User, patch: Partial<User>): User {
  throw new Error('Not implemented')
}

/**
 * Return the user without its `passwordHash` — safe to send over the wire.
 */
export function publicUser(u: User): Omit<User, 'passwordHash'> {
  throw new Error('Not implemented')
}

/**
 * Return just the identifying fields of a user.
 */
export function summary(u: User): Pick<User, 'id' | 'name'> {
  throw new Error('Not implemented')
}

/**
 * A mapping from every role to the list of permission strings it grants.
 * TODO: type this as a record keyed by every Role.
 */
export type PermissionsByRole = never // TODO
