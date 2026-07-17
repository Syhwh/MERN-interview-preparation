import type { Express } from 'express'

export type Priority = 'low' | 'med' | 'high'

/** A persisted task. `id` (UUID) and `createdAt` (ISO 8601) are server-generated. */
export interface Task {
  id: string
  title: string
  priority: Priority
  tags: string[]
  createdAt: string
}

/** Validated input for creating a task (defaults already applied). */
export interface TaskInput {
  title: string
  priority: Priority
  tags: string[]
}

/** Partial update — only the provided keys change. */
export interface TaskPatch {
  title?: string | undefined
  priority?: Priority | undefined
  tags?: string[] | undefined
}

export interface ListOptions {
  limit: number
  /** Opaque cursor: the id of the last item of the previous page. */
  cursor?: string | undefined
  priority?: Priority | undefined
  tag?: string | undefined
}

export interface Page {
  items: Task[]
  /** null on the last page. */
  nextCursor: string | null
}

/** Thrown by `list` when the cursor doesn't resolve under the current filters. */
export class InvalidCursorError extends Error {
  constructor(cursor: string) {
    super(`Unknown cursor: ${cursor}`)
    this.name = 'InvalidCursorError'
  }
}

/**
 * Storage contract the routes depend on. Promise-based so an SQL/document
 * store can implement it without changing a single route.
 */
export interface TaskRepo {
  create(input: TaskInput): Promise<Task>
  get(id: string): Promise<Task | undefined>
  /** Resolves undefined when the id doesn't exist. */
  update(id: string, patch: TaskPatch): Promise<Task | undefined>
  /** Resolves false when the id didn't exist (delete stays idempotent upstream). */
  delete(id: string): Promise<boolean>
  /**
   * Deterministic order: createdAt, then id. Filters apply before pagination.
   * Rejects with InvalidCursorError when the cursor can't be located.
   */
  list(options: ListOptions): Promise<Page>
}

/** In-memory TaskRepo — all state inside the instance, none global. */
export function createInMemoryRepo(): TaskRepo {
  throw new Error('Not implemented')
}

/**
 * The Tasks REST resource. See README.md for the full route contract.
 * Never calls app.listen.
 */
export function createApp(repo: TaskRepo): Express {
  throw new Error('Not implemented')
}
