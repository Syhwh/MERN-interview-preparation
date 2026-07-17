/**
 * Generic constraints — merge, pluckById, and a constrained Repository.
 * See README.md for the full contract.
 */

export interface Identifiable {
  id: string
}

export function merge<T extends object, U extends object>(a: T, b: U): T & U {
  // Fresh target — never mutate the inputs. Later source (`b`) wins on conflict.
  return Object.assign({}, a, b)
}

export function pluckById<T extends Identifiable>(
  items: readonly T[],
  id: string,
): T | undefined {
  return items.find((item) => item.id === id)
}

export class Repository<T extends Identifiable = Identifiable> {
  readonly #items = new Map<string, T>()

  add(item: T): void {
    this.#items.set(item.id, item)
  }

  get(id: string): T | undefined {
    return this.#items.get(id)
  }

  remove(id: string): boolean {
    return this.#items.delete(id)
  }

  list(): T[] {
    return [...this.#items.values()]
  }
}
