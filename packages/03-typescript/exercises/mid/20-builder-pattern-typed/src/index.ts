/**
 * Typed builder pattern — a fluent QueryBuilder.
 * See README.md for the full contract.
 */

export type Operator = '=' | '!=' | '<' | '<=' | '>' | '>='
export type Direction = 'asc' | 'desc'

export interface Filter {
  field: string
  op: Operator
  value: unknown
}

/** The immutable query object produced by `build()`. */
export interface Query {
  fields: string[]
  filters: Filter[]
  orderBy?: { field: string; direction: Direction }
  limit?: number
}

/** A fluent builder for `Query`. Every mutating method returns `this`. */
export class QueryBuilder {
  /** Adds fields to the projection. */
  select(...fields: string[]): this {
    throw new Error('Not implemented')
  }

  /** Adds a filter clause. */
  where(field: string, op: Operator, value: unknown): this {
    throw new Error('Not implemented')
  }

  /** Sets the sort (direction defaults to `'asc'`). */
  orderBy(field: string, direction: Direction = 'asc'): this {
    throw new Error('Not implemented')
  }

  /** Caps the number of rows. */
  limit(n: number): this {
    throw new Error('Not implemented')
  }

  /** Produces a fresh, immutable-ish snapshot of the accumulated query. */
  build(): Query {
    throw new Error('Not implemented')
  }
}
