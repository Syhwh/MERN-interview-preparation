import { randomUUID } from 'node:crypto'
import express from 'express'
import type { Express, NextFunction, Request, Response } from 'express'
import { z } from 'zod'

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

/** createdAt is not a total order (same-ms inserts are routine) — id breaks ties. */
function byCreatedAtThenId(a: Task, b: Task): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/** In-memory TaskRepo — all state inside the instance, none global. */
export function createInMemoryRepo(): TaskRepo {
  const tasks = new Map<string, Task>()

  return {
    async create(input) {
      const task: Task = {
        id: randomUUID(),
        title: input.title,
        priority: input.priority,
        tags: [...input.tags],
        createdAt: new Date().toISOString(),
      }
      tasks.set(task.id, task)
      return task
    },

    async get(id) {
      return tasks.get(id)
    },

    async update(id, patch) {
      const existing = tasks.get(id)
      if (existing === undefined) return undefined
      const updated: Task = {
        ...existing,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
        ...(patch.tags !== undefined ? { tags: [...patch.tags] } : {}),
      }
      tasks.set(id, updated)
      return updated
    },

    async delete(id) {
      return tasks.delete(id)
    },

    async list({ limit, cursor, priority, tag }) {
      let rows = [...tasks.values()].sort(byCreatedAtThenId)
      if (priority !== undefined) rows = rows.filter((t) => t.priority === priority)
      if (tag !== undefined) rows = rows.filter((t) => t.tags.includes(tag))

      let start = 0
      if (cursor !== undefined) {
        const at = rows.findIndex((t) => t.id === cursor)
        if (at === -1) throw new InvalidCursorError(cursor)
        start = at + 1
      }

      const items = rows.slice(start, start + limit)
      const last = items.at(-1)
      const hasMore = start + items.length < rows.length
      return { items, nextCursor: hasMore && last !== undefined ? last.id : null }
    },
  }
}

// ---------------------------------------------------------------------------
// Validation schemas — shared field rules, one schema per operation.
// ---------------------------------------------------------------------------

const prioritySchema = z.enum(['low', 'med', 'high'])
const titleSchema = z.string().min(1, 'title must not be empty').max(200)
const tagsSchema = z
  .array(z.string().min(1))
  .max(10)
  .refine((tags) => new Set(tags).size === tags.length, { message: 'tags must be unique' })

const createTaskSchema = z
  .object({
    title: titleSchema,
    priority: prioritySchema.default('med'),
    tags: tagsSchema.default([]),
  })
  .strict()

const patchTaskSchema = z
  .object({
    title: titleSchema,
    priority: prioritySchema,
    tags: tagsSchema,
  })
  .strict()
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'at least one field is required',
  })

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().min(1).optional(),
  priority: prioritySchema.optional(),
  tag: z.string().min(1).optional(),
})

// ---------------------------------------------------------------------------
// Error envelope helpers — the response shapes are part of the contract.
// ---------------------------------------------------------------------------

function sendError(res: Response, status: number, message: string): void {
  res.status(status).json({ error: { message, status } })
}

function sendValidationError(res: Response, error: z.ZodError): void {
  const issues = error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }))
  res.status(400).json({ error: { message: 'Validation failed', status: 400, issues } })
}

/** body-parser tags its JSON parse failures — don't match unrelated SyntaxErrors. */
function isJsonParseError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    (err as SyntaxError & { type?: unknown }).type === 'entity.parse.failed'
  )
}

/**
 * The Tasks REST resource. See README.md for the full route contract.
 * Never calls app.listen.
 */
export function createApp(repo: TaskRepo): Express {
  const app = express()
  app.use(express.json())

  // Express 5 forwards rejected async handlers to the error handler natively,
  // so routes below throw/reject freely — no per-route try/catch.

  app.post('/tasks', async (req, res) => {
    const parsed = createTaskSchema.safeParse(req.body)
    if (!parsed.success) {
      sendValidationError(res, parsed.error)
      return
    }
    const task = await repo.create(parsed.data)
    res.status(201).location(`/tasks/${task.id}`).json(task)
  })

  app.get('/tasks', async (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query)
    if (!parsed.success) {
      sendValidationError(res, parsed.error)
      return
    }
    const page = await repo.list(parsed.data) // InvalidCursorError → error handler
    res.json(page)
  })

  app.get('/tasks/:id', async (req, res) => {
    const task = await repo.get(req.params.id)
    if (task === undefined) {
      sendError(res, 404, 'Task not found')
      return
    }
    res.json(task)
  })

  app.patch('/tasks/:id', async (req, res) => {
    const parsed = patchTaskSchema.safeParse(req.body)
    if (!parsed.success) {
      sendValidationError(res, parsed.error)
      return
    }
    const updated = await repo.update(req.params.id, parsed.data)
    if (updated === undefined) {
      sendError(res, 404, 'Task not found')
      return
    }
    res.json(updated)
  })

  app.delete('/tasks/:id', async (req, res) => {
    // DELETE is idempotent: whether the row existed or not, it's gone now.
    await repo.delete(req.params.id)
    res.status(204).end()
  })

  // Unknown routes get the JSON envelope, not Express's HTML error page.
  app.use((_req, res) => {
    sendError(res, 404, 'Not Found')
  })

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err)
      return
    }
    if (err instanceof InvalidCursorError) {
      sendError(res, 400, err.message)
      return
    }
    if (isJsonParseError(err)) {
      sendError(res, 400, 'Malformed JSON body')
      return
    }
    sendError(res, 500, 'Internal Server Error')
  })

  return app
}
