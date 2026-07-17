/**
 * The shared contract: zod schemas + inferred types for the /notes API.
 *
 * Single source of truth — each schema is written once and is both the runtime
 * validator and the origin of the static type. Server and client both import
 * from here; neither declares a shape of its own.
 */
import { z } from 'zod'

export const NoteSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  body: z.string(),
  createdAt: z.string().datetime(),
})

/** What a caller sends to create a note — no `id`, no `createdAt`. */
export const CreateNoteInputSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string(),
})

export const ApiIssueSchema = z.object({
  path: z.array(z.union([z.string(), z.number()])),
  message: z.string(),
})

/** The wire shape of every non-2xx response the server produces. */
export const ApiErrorSchema = z.object({
  error: z.object({
    message: z.string(),
    status: z.number().int(),
    issues: z.array(ApiIssueSchema).optional(),
  }),
})

export type Note = z.infer<typeof NoteSchema>
export type CreateNoteInput = z.infer<typeof CreateNoteInputSchema>
export type ApiIssue = z.infer<typeof ApiIssueSchema>
export type ApiError = z.infer<typeof ApiErrorSchema>
