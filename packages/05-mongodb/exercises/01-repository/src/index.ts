import type { Db } from 'mongodb'

/** Input accepted by `create` and `bulkUpsertByEmail`. `createdAt` is repo-assigned. */
export interface CreateUserInput {
  email: string
  name: string
  age: number
  tags: string[]
  bio: string
}

/** The repository's public shape — note `id: string`, never an ObjectId. */
export interface User extends CreateUserInput {
  id: string
  createdAt: Date
}

/** What `list` returns: a `User` without the heavy `bio` field. */
export type UserSummary = Omit<User, 'bio'>

export interface ListFilter {
  /** Users whose `tags` array contains this value. */
  tag?: string
  /** Users with `age >= minAge`. */
  minAge?: number
}

export type ListSort = 'newest' | 'name'

export interface ListOptions {
  filter?: ListFilter
  /** Defaults to 'newest'. */
  sort?: ListSort
  limit?: number
  skip?: number
}

export interface BulkUpsertResult {
  upserted: number
  modified: number
}

/** Thrown when a write would violate the unique (case-insensitive) email index. */
export class DuplicateEmailError extends Error {
  readonly email: string

  constructor(email: string, options?: ErrorOptions) {
    super(`A user with email "${email}" already exists`, options)
    this.name = 'DuplicateEmailError'
    this.email = email
  }
}

export interface UserRepo {
  /** Creates the unique email index backing duplicate detection. Idempotent. */
  ensureIndexes(): Promise<void>
  create(input: CreateUserInput): Promise<User>
  /** Invalid ObjectId strings return null — they never throw. */
  findById(id: string): Promise<User | null>
  /** Case-insensitive email lookup. */
  findByEmail(email: string): Promise<User | null>
  /** Summaries only — `bio` is excluded via projection. */
  list(options?: ListOptions): Promise<UserSummary[]>
  /** $sets only the fields present in `patch`; null when id is missing/invalid. */
  update(id: string, patch: Partial<CreateUserInput>): Promise<User | null>
  remove(id: string): Promise<boolean>
  /** Single bulkWrite of upserts keyed by (case-insensitive) email. */
  bulkUpsertByEmail(users: CreateUserInput[]): Promise<BulkUpsertResult>
}

export function createUserRepo(db: Db): UserRepo {
  throw new Error('Not implemented')
}
