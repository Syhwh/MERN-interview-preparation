import { MongoServerError, ObjectId } from 'mongodb'
import type { AnyBulkWriteOperation, Collection, Db, Filter, Sort } from 'mongodb'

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

/** Internal storage shape. Never exported — the ObjectId stops at this file. */
interface UserDoc {
  _id: ObjectId
  email: string
  name: string
  age: number
  tags: string[]
  bio: string
  createdAt: Date
}

type UserSummaryDoc = Omit<UserDoc, 'bio'>

/**
 * Case-insensitivity via collation (strength 2 = ignore case/diacritics) rather
 * than a normalized shadow field: it preserves the user's original casing and
 * one index enforces uniqueness AND serves lookups. The cost: every email query
 * must repeat the collation — which is why it lives in exactly one constant.
 */
const EMAIL_COLLATION = { locale: 'en', strength: 2 } as const

const DUPLICATE_KEY = 11000

function isDuplicateKey(err: unknown): boolean {
  return err instanceof MongoServerError && err.code === DUPLICATE_KEY
}

function parseId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null
}

function toUser({ _id, ...rest }: UserDoc): User {
  return { id: _id.toHexString(), ...rest }
}

function toSummary({ _id, ...rest }: UserSummaryDoc): UserSummary {
  return { id: _id.toHexString(), ...rest }
}

export function createUserRepo(db: Db): UserRepo {
  const users: Collection<UserDoc> = db.collection('users')

  return {
    async ensureIndexes() {
      await users.createIndex(
        { email: 1 },
        { unique: true, collation: EMAIL_COLLATION, name: 'uniq_email_ci' },
      )
    },

    async create(input) {
      // Generate _id client-side so the return value needs no second read.
      const doc: UserDoc = { _id: new ObjectId(), ...input, createdAt: new Date() }
      try {
        await users.insertOne(doc)
      } catch (err) {
        if (isDuplicateKey(err)) throw new DuplicateEmailError(input.email, { cause: err })
        throw err
      }
      return toUser(doc)
    },

    async findById(id) {
      const oid = parseId(id)
      if (!oid) return null
      const doc = await users.findOne({ _id: oid })
      return doc ? toUser(doc) : null
    },

    async findByEmail(email) {
      const doc = await users.findOne({ email }, { collation: EMAIL_COLLATION })
      return doc ? toUser(doc) : null
    },

    async list(options = {}) {
      const { filter = {}, sort = 'newest', limit, skip } = options

      const query: Filter<UserDoc> = {}
      if (filter.tag !== undefined) query.tags = filter.tag
      if (filter.minAge !== undefined) query.age = { $gte: filter.minAge }

      // '_id' tie-break keeps 'newest' stable when createdAt collides at ms
      // resolution (ObjectIds are monotonic within a process).
      const sortSpec: Sort = sort === 'name' ? { name: 1, _id: 1 } : { createdAt: -1, _id: -1 }

      let cursor = users.find(query).project<UserSummaryDoc>({ bio: 0 }).sort(sortSpec)
      if (skip !== undefined) cursor = cursor.skip(skip)
      if (limit !== undefined) cursor = cursor.limit(limit)

      const docs = await cursor.toArray()
      return docs.map(toSummary)
    },

    async update(id, patch) {
      const oid = parseId(id)
      if (!oid) return null

      const fields: Partial<CreateUserInput> = {}
      if (patch.email !== undefined) fields.email = patch.email
      if (patch.name !== undefined) fields.name = patch.name
      if (patch.age !== undefined) fields.age = patch.age
      if (patch.tags !== undefined) fields.tags = patch.tags
      if (patch.bio !== undefined) fields.bio = patch.bio

      // An empty $set is a server error — an empty patch is just a read.
      if (Object.keys(fields).length === 0) {
        const doc = await users.findOne({ _id: oid })
        return doc ? toUser(doc) : null
      }

      try {
        const doc = await users.findOneAndUpdate(
          { _id: oid },
          { $set: fields },
          { returnDocument: 'after' },
        )
        return doc ? toUser(doc) : null
      } catch (err) {
        if (isDuplicateKey(err) && patch.email !== undefined) {
          throw new DuplicateEmailError(patch.email, { cause: err })
        }
        throw err
      }
    },

    async remove(id) {
      const oid = parseId(id)
      if (!oid) return false
      const result = await users.deleteOne({ _id: oid })
      return result.deletedCount === 1
    },

    async bulkUpsertByEmail(inputs) {
      if (inputs.length === 0) return { upserted: 0, modified: 0 }

      const now = new Date()
      const ops: AnyBulkWriteOperation<UserDoc>[] = inputs.map(({ email, ...rest }) => ({
        updateOne: {
          // On insert, `email` is derived from the filter's equality condition;
          // `createdAt` only applies then — updates never reset it.
          filter: { email },
          update: { $set: rest, $setOnInsert: { createdAt: now } },
          upsert: true,
          collation: EMAIL_COLLATION,
        },
      }))

      const result = await users.bulkWrite(ops, { ordered: true })
      return { upserted: result.upsertedCount, modified: result.modifiedCount }
    },
  }
}
