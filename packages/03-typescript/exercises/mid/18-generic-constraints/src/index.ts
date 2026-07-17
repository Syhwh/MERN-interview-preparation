/**
 * Generic constraints — merge, pluckById, and a constrained Repository.
 * See README.md for the full contract.
 */

/** Anything with a stable string id. */
export interface Identifiable {
  id: string
}

/** Shallow-merges two objects; keys in `b` win on conflict. */
export function merge<T extends object, U extends object>(a: T, b: U): T & U {
  throw new Error('Not implemented')
}

/** Finds the item whose `id` matches, or `undefined`. */
export function pluckById<T extends Identifiable>(
  items: readonly T[],
  id: string,
): T | undefined {
  throw new Error('Not implemented')
}

/** A store constrained to id-bearing entities, defaulting to `Identifiable`. */
export class Repository<T extends Identifiable = Identifiable> {
  add(item: T): void {
    throw new Error('Not implemented')
  }

  get(id: string): T | undefined {
    throw new Error('Not implemented')
  }

  remove(id: string): boolean {
    throw new Error('Not implemented')
  }

  list(): T[] {
    throw new Error('Not implemented')
  }
}
