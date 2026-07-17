import type { Collection, ObjectId } from 'mongodb'

export interface EventDoc {
  _id: ObjectId
  userId: string
  type: string
  createdAt: Date
  payload: { size: number }
}

/**
 * Create the index(es) that make findUserEventsPage, countEventsByType, and
 * latestEventPerUser index-served. Idempotent. (Two indexes suffice.)
 */
export async function ensureEventIndexes(collection: Collection<EventDoc>): Promise<void> {
  throw new Error('Not implemented')
}

/**
 * Events for one userId + type with createdAt < before, newest first, capped at limit.
 * Served by the compound index with no in-memory sort.
 */
export async function findUserEventsPage(
  collection: Collection<EventDoc>,
  userId: string,
  type: string,
  before: Date,
  limit: number,
): Promise<EventDoc[]> {
  throw new Error('Not implemented')
}

/**
 * Count of events of a given type. Must be a covered query (zero documents examined).
 */
export async function countEventsByType(
  collection: Collection<EventDoc>,
  type: string,
): Promise<number> {
  throw new Error('Not implemented')
}

/**
 * The single newest event for each requested userId, exploiting the compound index's
 * descending createdAt ordering. UserIds with no events are omitted.
 */
export async function latestEventPerUser(
  collection: Collection<EventDoc>,
  userIds: string[],
): Promise<EventDoc[]> {
  throw new Error('Not implemented')
}
