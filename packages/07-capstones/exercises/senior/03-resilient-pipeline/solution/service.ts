/**
 * The in-process link service the pipeline drives.
 *
 * A URL-shortener-style HTTP service: POST a URL, get back a stable short
 * link. The one property that makes retries safe is that create is
 * **idempotent by the natural key** (the URL): re-POSTing a URL that already
 * has a link returns the existing record instead of minting a second one. See
 * DECISION.md for why the URL is the key rather than a client-supplied token.
 *
 * `store` is exposed so tests can inspect how many records actually landed —
 * the collision-freedom probe reads `store.count()`.
 */
import express from 'express'
import type { Express, NextFunction, Request, Response } from 'express'
import { CreateLinkInputSchema, LinkSchema } from './contract.js'
import type { ApiError, Link } from './contract.js'

/** Persistence boundary. `save` is the whole idempotency contract. */
export interface LinkStore {
  /**
   * Persist `url` under a stable code and return the record. Idempotent: the
   * same URL always maps to the same single record. The check-and-insert is
   * synchronous (no `await` between lookup and write), so concurrent creates of
   * the same URL cannot both insert.
   */
  save(url: string): Link
  get(code: string): Link | undefined
  /** How many distinct records exist — the collision-freedom observable. */
  count(): number
  all(): Link[]
}

const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

function toBase62(n: number): string {
  if (n === 0) return BASE62.charAt(0)
  let out = ''
  let value = n
  while (value > 0) {
    out = BASE62.charAt(value % 62) + out
    value = Math.floor(value / 62)
  }
  return out
}

/**
 * In-memory store. A URL→record index makes create idempotent by construction:
 * a repeated URL is a lookup, never a second insert. Codes are the base62 of a
 * monotonic counter, so distinct URLs never collide either.
 */
export function createLinkStore(): LinkStore {
  const byCode = new Map<string, Link>()
  const byUrl = new Map<string, Link>()
  let counter = 1_000_000

  return {
    save(url) {
      const existing = byUrl.get(url)
      if (existing !== undefined) return existing
      const code = toBase62(counter)
      counter += 1
      const link: Link = { code, url }
      byCode.set(code, link)
      byUrl.set(url, link)
      return link
    },
    get(code) {
      return byCode.get(code)
    },
    count() {
      return byCode.size
    },
    all() {
      return [...byCode.values()]
    },
  }
}

export interface ServiceConfig {
  /**
   * Artificial per-request latency (ms) applied *after* the write commits. Lets
   * a test make requests genuinely overlap so the concurrency bound is
   * observable; it never affects idempotency because the commit is already done.
   */
  processingDelayMs?: number
}

export interface Service {
  app: Express
  store: LinkStore
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** Every error leaves through here, so ApiErrorSchema conformance is structural. */
function sendError(res: Response, status: number, message: string): void {
  const body: ApiError = { error: { message, status } }
  res.status(status).json(body)
}

/** Build the service. Returns the Express app and a handle on its store. */
export function createService(config: ServiceConfig = {}): Service {
  const store = createLinkStore()
  const delayMs = config.processingDelayMs ?? 0
  const app = express()
  app.use(express.json())

  app.post('/links', async (req, res) => {
    const parsed = CreateLinkInputSchema.safeParse(req.body)
    if (!parsed.success) {
      return sendError(res, 400, parsed.error.issues[0]?.message ?? 'invalid link payload')
    }
    // Commit synchronously BEFORE any await: the idempotency check-and-insert
    // must not straddle a yield point, or two concurrent creates of the same
    // URL could both pass the lookup.
    const link = store.save(parsed.data.url)
    if (delayMs > 0) await sleep(delayMs)
    res.status(201).json(LinkSchema.parse(link))
  })

  app.get('/links/:code', (req, res) => {
    const link = store.get(req.params.code)
    if (link === undefined) return sendError(res, 404, `unknown code '${req.params.code}'`)
    res.json(LinkSchema.parse(link))
  })

  app.use((req: Request, res: Response) => {
    sendError(res, 404, `no route for ${req.method} ${req.path}`)
  })
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) return sendError(res, 400, 'malformed JSON body')
    sendError(res, 500, 'internal server error')
  })

  return { app, store }
}
