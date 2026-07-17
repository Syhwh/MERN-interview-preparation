/**
 * Classes & interfaces — a small repository/service layer.
 * See README.md for the full contract.
 */

/** Anything storable: identified by a stable string `id`. */
export interface Repository<T extends { id: string }> {
  /** Returns the entity with `id`, or `undefined` if none is stored. */
  getById(id: string): T | undefined
  /** Inserts or replaces the entity keyed by its `id`. */
  save(item: T): void
  /** Removes the entity with `id`; returns whether something was removed. */
  delete(id: string): boolean
  /** Every stored entity, in insertion order. */
  all(): T[]
}

export interface User {
  id: string
  name: string
  email: string
}

/**
 * Shared service behaviour on top of a `Repository`. Subclasses supply the
 * per-entity `describe` (the abstract hook) and may override `notFoundMessage`.
 */
export abstract class BaseService<T extends { id: string }> {
  constructor(protected readonly repo: Repository<T>) {}

  /** Fetches by id or throws with `notFoundMessage(id)`. */
  getOrThrow(id: string): T {
    throw new Error('Not implemented')
  }

  /** Number of stored entities. */
  count(): number {
    throw new Error('Not implemented')
  }

  /** Human-readable description of every entity. */
  describeAll(): string[] {
    throw new Error('Not implemented')
  }

  /** Message used by `getOrThrow` when an id is missing. Overridable. */
  protected notFoundMessage(id: string): string {
    throw new Error('Not implemented')
  }

  /** The one thing subclasses must define: how to describe an entity. */
  protected abstract describe(item: T): string
}

/** In-memory `Repository<User>`. */
export class InMemoryUserRepo implements Repository<User> {
  getById(id: string): User | undefined {
    throw new Error('Not implemented')
  }

  save(item: User): void {
    throw new Error('Not implemented')
  }

  delete(id: string): boolean {
    throw new Error('Not implemented')
  }

  all(): User[] {
    throw new Error('Not implemented')
  }
}

/** Concrete service over users. */
export class UserService extends BaseService<User> {
  protected override describe(user: User): string {
    throw new Error('Not implemented')
  }

  protected override notFoundMessage(id: string): string {
    throw new Error('Not implemented')
  }
}
