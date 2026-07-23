/**
 * Placement assessment — js-async. Closed book.
 *
 * Implement all six functions in plain modern JavaScript (ESM). No external
 * libraries. Each function belongs to one capability thread:
 *
 *   promise-chaining        → getUserBadge, sequenceSteps
 *   sequential-vs-parallel  → runSequential, runConcurrent
 *   await-error-handling    → attempt, withCleanup
 */

/**
 * @typedef {object} BadgeApi
 * @property {(userId: string) => Promise<{ id: string, name: string, teamId: string }>} getUser
 * @property {(teamId: string) => Promise<{ id: string, name: string }>} getTeam
 */

/**
 * Look up a user, then their team, and produce the badge line
 * `"<user.name> @ <team.name>"`.
 *
 * - Call `api.getUser(userId)` first; use its result to call `api.getTeam(user.teamId)`.
 * - Return the chain — the caller must be able to `await` / `.then` your result.
 * - Do not nest the second call inside the first callback body without returning it.
 * - If either call rejects, the returned promise rejects with that same error —
 *   a single `.catch` at the call site must see it unchanged.
 *
 * @param {BadgeApi} api
 * @param {string} userId
 * @returns {Promise<string>}
 */
export function getUserBadge(api, userId) {
  throw new Error('Not implemented')
}

/**
 * Thread a starting value through a pipeline of async steps.
 *
 * - Each step is `(value) => Promise<next>` (a step may also return a plain value).
 * - Step `n + 1` receives the resolved result of step `n`; step 0 receives `initial`.
 * - Resolve with the final step's result (or `initial` when `steps` is empty).
 * - If any step rejects (or throws), the remaining steps are never invoked and the
 *   returned promise rejects with that same error.
 *
 * @template T
 * @param {T} initial
 * @param {Array<(value: any) => any>} steps
 * @returns {Promise<any>}
 */
export function sequenceSteps(initial, steps) {
  throw new Error('Not implemented')
}

/**
 * Run promise-returning task factories one at a time.
 *
 * - `tasks` is an array of `() => Promise` factories.
 * - Each factory is invoked only after the previous task has resolved.
 * - Resolve with the results in input order. Empty input resolves to `[]`.
 * - Total time for N tasks is the SUM of their durations.
 *
 * @param {Array<() => Promise<any>>} tasks
 * @returns {Promise<any[]>}
 */
export function runSequential(tasks) {
  throw new Error('Not implemented')
}

/**
 * Run promise-returning task factories all at once.
 *
 * - Invoke every factory immediately (before any task settles).
 * - Resolve with the results in INPUT order, not completion order.
 * - Empty input resolves to `[]`.
 * - Total time for N tasks is the MAX of their durations.
 *
 * @param {Array<() => Promise<any>>} tasks
 * @returns {Promise<any[]>}
 */
export function runConcurrent(tasks) {
  throw new Error('Not implemented')
}

/**
 * Call `fn` and capture its outcome without ever rejecting.
 *
 * - Success → resolve `{ ok: true, value }` (`fn` may return a promise or a plain value).
 * - `fn` throws synchronously → resolve `{ ok: false, error, kind: 'sync' }`.
 * - `fn` returns a promise that rejects → resolve `{ ok: false, error, kind: 'async' }`.
 * - `error` is the ORIGINAL thrown/rejected value — never wrapped or stringified.
 *
 * @param {() => any} fn
 * @returns {Promise<{ ok: true, value: any } | { ok: false, error: any, kind: 'sync' | 'async' }>}
 */
export function attempt(fn) {
  throw new Error('Not implemented')
}

/**
 * Run an async task with a guaranteed cleanup step.
 *
 * - Await `task()`; then run AND await `cleanup()` — on success and on failure,
 *   including when `task` throws synchronously.
 * - On success, resolve with the task's value (cleanup's return value is ignored).
 * - On failure, reject with the task's ORIGINAL error after cleanup has run —
 *   never swallow it or replace it with `undefined`.
 * - `cleanup` itself is assumed not to throw.
 *
 * @param {() => Promise<any>} task
 * @param {() => (void | Promise<void>)} cleanup
 * @returns {Promise<any>}
 */
export function withCleanup(task, cleanup) {
  throw new Error('Not implemented')
}
