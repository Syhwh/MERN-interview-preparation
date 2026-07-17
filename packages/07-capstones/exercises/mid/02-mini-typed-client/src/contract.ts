/**
 * The shared contract: zod schemas + inferred types for the /notes API.
 *
 * This module is the single source of truth. The server validates requests
 * against it; the client validates responses against it. Neither side declares
 * a shape of its own — every type is derived from a schema.
 *
 * STUB NOTE: the placeholder schemas below throw `Not implemented` when they are
 * evaluated at module load, so importing `../src/index.js` throws until you
 * implement them — that is the intended failing state (see README). In your
 * implementation, replace the hand-written types with `z.infer` of the real
 * schemas.
 */
import type { z } from 'zod'

/** A stored note. `createdAt` is an ISO-8601 datetime string. */
export interface Note {
  id: string
  title: string
  body: string
  createdAt: string
}

/** What a caller sends to create a note — no `id`, no `createdAt`. */
export interface CreateNoteInput {
  title: string
  body: string
}

export interface ApiIssue {
  path: (string | number)[]
  message: string
}

/** The wire shape of every non-2xx response the server produces. */
export interface ApiError {
  error: {
    message: string
    status: number
    issues?: ApiIssue[] | undefined
  }
}

/** Placeholder that satisfies the type checker; evaluating it throws. */
function notImplemented(): never {
  throw new Error('Not implemented')
}

export const NoteSchema: z.ZodType<Note> = notImplemented()
export const CreateNoteInputSchema: z.ZodType<CreateNoteInput> = notImplemented()
export const ApiIssueSchema: z.ZodType<ApiIssue> = notImplemented()
export const ApiErrorSchema: z.ZodType<ApiError> = notImplemented()
