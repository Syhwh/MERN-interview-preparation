/**
 * The shared contract for the link service: zod schemas + inferred types.
 *
 * Single source of truth. The service validates the request body against it
 * and serializes success bodies through it; the client validates every
 * response against it. Neither side declares a shape of its own — a malformed
 * response is caught structurally rather than propagated as `undefined`.
 */
import { z } from 'zod'

/** A stored short link — the resource this pipeline creates. */
export const LinkSchema = z.object({
  code: z.string().min(1),
  url: z.string().url(),
})

/** Create body: an http(s) URL. Non-http(s) URLs are rejected at the edge. */
export const CreateLinkInputSchema = z.object({
  url: z
    .string({ required_error: 'url is required' })
    .url('must be a valid URL')
    .refine((value) => {
      try {
        const { protocol } = new URL(value)
        return protocol === 'http:' || protocol === 'https:'
      } catch {
        return false
      }
    }, 'must be an http(s) URL'),
})

/** The wire shape of every non-2xx response the service produces. */
export const ApiErrorSchema = z.object({
  error: z.object({
    message: z.string(),
    status: z.number().int(),
  }),
})

export type Link = z.infer<typeof LinkSchema>
export type CreateLinkInput = z.infer<typeof CreateLinkInputSchema>
export type ApiError = z.infer<typeof ApiErrorSchema>
