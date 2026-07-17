/**
 * The shared contract: zod schemas + inferred types for the /users API.
 *
 * Single source of truth — the schemas are the runtime validators AND the
 * origin of every static type. Server and client both import from here;
 * neither declares a shape of its own.
 */
import { z } from 'zod'

export const RoleSchema = z.enum(['admin', 'member'])

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1).max(100),
  role: RoleSchema,
})

/** No `id` (the server assigns it); `role` defaults to 'member' when omitted. */
export const CreateUserInputSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  role: RoleSchema.default('member'),
})

/** Partial update: strict (unknown keys rejected) and at least one key required. */
export const UpdateUserInputSchema = z
  .object({
    email: z.string().email(),
    name: z.string().min(1).max(100),
    role: RoleSchema,
  })
  .partial()
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'at least one field must be provided',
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

export type Role = z.infer<typeof RoleSchema>
export type User = z.infer<typeof UserSchema>
/** What callers send — the default makes `role` optional on the way in. */
export type CreateUserInput = z.input<typeof CreateUserInputSchema>
/** What parsing yields — the default has been applied. */
export type CreateUserParsed = z.output<typeof CreateUserInputSchema>
export type UpdateUserInput = z.infer<typeof UpdateUserInputSchema>
export type ApiIssue = z.infer<typeof ApiIssueSchema>
export type ApiError = z.infer<typeof ApiErrorSchema>
