import type { Server } from 'node:http'
import type { RequestHandler } from 'express'

export interface ShutdownResult {
  /** true if the grace period elapsed before in-flight requests drained. */
  forced: boolean
  /** Errors thrown by cleanup hooks — collected, never fatal. */
  hookErrors: Error[]
}

export interface ShutdownManager {
  /** Run the shutdown sequence. Idempotent: repeat calls return the same promise. */
  shutdown(): Promise<ShutdownResult>
  /** True once shutdown() has begun (drives the health endpoint). */
  readonly isShuttingDown: boolean
  /** Register a cleanup hook; hooks run LIFO at shutdown. */
  onCleanup(fn: () => Promise<void>): void
  /** Middleware that counts this request while it is being served. */
  track: RequestHandler
}

export interface ShutdownOptions {
  gracePeriodMs: number
  onCleanup?: Array<() => Promise<void>>
}

/**
 * Orchestrate graceful shutdown of an http.Server. See README.md for the
 * full sequence and semantics. Does not call process.exit.
 */
export function createShutdownManager(
  server: Server,
  options: ShutdownOptions,
): ShutdownManager {
  throw new Error('Not implemented')
}

/**
 * Standalone in-flight tracking middleware. Prefer `manager.track`, which is
 * bound to a manager; this factory exists for the documented signature.
 */
export function trackInFlight(): RequestHandler {
  throw new Error('Not implemented')
}

/** 200 { status: 'ok' } normally; 503 { status: 'draining' } once shutting down. */
export function healthHandler(manager: ShutdownManager): RequestHandler {
  throw new Error('Not implemented')
}
