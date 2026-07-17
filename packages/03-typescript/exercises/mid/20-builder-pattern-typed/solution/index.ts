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

export interface Query {
  fields: string[]
  filters: Filter[]
  orderBy?: { field: string; direction: Direction }
  limit?: number
}

export class QueryBuilder {
  readonly #fields: string[] = []
  readonly #filters: Filter[] = []
  #orderBy: { field: string; direction: Direction } | undefined = undefined
  #limit: number | undefined = undefined

  select(...fields: string[]): this {
    this.#fields.push(...fields)
    return this
  }

  where(field: string, op: Operator, value: unknown): this {
    this.#filters.push({ field, op, value })
    return this
  }

  orderBy(field: string, direction: Direction = 'asc'): this {
    this.#orderBy = { field, direction }
    return this
  }

  limit(n: number): this {
    this.#limit = n
    return this
  }

  build(): Query {
    // Fresh copies so a later mutation of the builder never leaks into an
    // already-built query. Optional keys are omitted (not set to undefined) to
    // honour exactOptionalPropertyTypes.
    const query: Query = {
      fields: [...this.#fields],
      filters: this.#filters.map((f) => ({ ...f })),
    }
    if (this.#orderBy !== undefined) query.orderBy = { ...this.#orderBy }
    if (this.#limit !== undefined) query.limit = this.#limit
    return query
  }
}
