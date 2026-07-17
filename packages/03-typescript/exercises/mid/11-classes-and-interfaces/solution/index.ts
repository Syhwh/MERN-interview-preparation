/**
 * Classes & interfaces — a small repository/service layer.
 * See README.md for the full contract.
 */

export interface Repository<T extends { id: string }> {
  getById(id: string): T | undefined
  save(item: T): void
  delete(id: string): boolean
  all(): T[]
}

export interface User {
  id: string
  name: string
  email: string
}

export abstract class BaseService<T extends { id: string }> {
  constructor(protected readonly repo: Repository<T>) {}

  getOrThrow(id: string): T {
    const found = this.repo.getById(id)
    if (found === undefined) throw new Error(this.notFoundMessage(id))
    return found
  }

  count(): number {
    return this.repo.all().length
  }

  describeAll(): string[] {
    return this.repo.all().map((item) => this.describe(item))
  }

  protected notFoundMessage(id: string): string {
    return `Entity "${id}" not found`
  }

  protected abstract describe(item: T): string
}

export class InMemoryUserRepo implements Repository<User> {
  // Map preserves insertion order and gives O(1) id lookup.
  readonly #store = new Map<string, User>()

  getById(id: string): User | undefined {
    return this.#store.get(id)
  }

  save(item: User): void {
    this.#store.set(item.id, item)
  }

  delete(id: string): boolean {
    return this.#store.delete(id)
  }

  all(): User[] {
    return [...this.#store.values()]
  }
}

export class UserService extends BaseService<User> {
  protected override describe(user: User): string {
    return `${user.name} <${user.email}>`
  }

  protected override notFoundMessage(id: string): string {
    return `No user with id "${id}"`
  }
}
