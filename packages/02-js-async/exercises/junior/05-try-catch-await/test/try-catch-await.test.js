import { describe, expect, it, vi } from 'vitest'
import { attempt, withCleanup } from '../src/index.js'

function deferred() {
  let resolve
  let reject
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  void promise.catch(() => {})
  return { promise, resolve, reject }
}

describe('attempt — success', () => {
  it('resolves { ok: true, value } when a sync fn returns a value', async () => {
    await expect(attempt(() => 42)).resolves.toEqual({ ok: true, value: 42 })
  })

  it('resolves { ok: true, value } when an async fn resolves', async () => {
    await expect(attempt(async () => 'hi')).resolves.toEqual({ ok: true, value: 'hi' })
  })

  it('carries falsy success values through unchanged (0, "", null, false)', async () => {
    await expect(attempt(() => 0)).resolves.toEqual({ ok: true, value: 0 })
    await expect(attempt(() => '')).resolves.toEqual({ ok: true, value: '' })
    await expect(attempt(async () => null)).resolves.toEqual({ ok: true, value: null })
    await expect(attempt(() => false)).resolves.toEqual({ ok: true, value: false })
  })
})

describe('attempt — synchronous throw', () => {
  it('reports kind "sync" when fn throws synchronously', async () => {
    const boom = new Error('sync boom')
    const result = await attempt(() => {
      throw boom
    })
    expect(result).toEqual({ ok: false, error: boom, kind: 'sync' })
  })

  it('preserves the original error identity — does not wrap it', async () => {
    const boom = new Error('exact')
    const result = await attempt(() => {
      throw boom
    })
    expect(result.error).toBe(boom) // same reference, not a copy or a wrapper
  })

  it('handles a thrown non-Error value', async () => {
    const result = await attempt(() => {
      throw 'a string'
    })
    expect(result).toEqual({ ok: false, error: 'a string', kind: 'sync' })
  })
})

describe('attempt — asynchronous rejection', () => {
  it('reports kind "async" when the returned promise rejects', async () => {
    const boom = new Error('async boom')
    const result = await attempt(async () => {
      throw boom
    })
    expect(result).toEqual({ ok: false, error: boom, kind: 'async' })
  })

  it('preserves the original error identity on the async path', async () => {
    const boom = new Error('exact async')
    const result = await attempt(() => Promise.reject(boom))
    expect(result.error).toBe(boom)
  })

  it('distinguishes an async rejection from a sync throw by kind', async () => {
    const sync = await attempt(() => {
      throw new Error('x')
    })
    const asyncResult = await attempt(async () => {
      throw new Error('x')
    })
    expect(sync.kind).toBe('sync')
    expect(asyncResult.kind).toBe('async')
  })
})

describe('withCleanup', () => {
  it('resolves with the task value and runs cleanup on success', async () => {
    const cleanup = vi.fn()
    await expect(withCleanup(() => 'done', cleanup)).resolves.toBe('done')
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('runs cleanup even when the task rejects, then rejects with the original error', async () => {
    const boom = new Error('task failed')
    const cleanup = vi.fn()
    await expect(
      withCleanup(async () => {
        throw boom
      }, cleanup),
    ).rejects.toBe(boom)
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('awaits an async cleanup before the returned promise settles', async () => {
    const order = []
    const task = () => {
      order.push('task')
      return 'v'
    }
    const cleanup = async () => {
      await Promise.resolve()
      order.push('cleanup')
    }
    await withCleanup(task, cleanup)
    expect(order).toEqual(['task', 'cleanup'])
  })

  it('keeps a successful task pending until deferred cleanup resolves', async () => {
    const cleanup = deferred()
    let settled = false
    const result = withCleanup(() => 'value', () => cleanup.promise).then((value) => {
      settled = true
      return value
    })

    await Promise.resolve()
    expect(settled).toBe(false)
    cleanup.resolve()
    await expect(result).resolves.toBe('value')
    expect(settled).toBe(true)
  })

  it('keeps a failed task pending until deferred cleanup resolves', async () => {
    const taskReason = new Error('task failed')
    const cleanup = deferred()
    let settled = false
    const result = withCleanup(
      () => Promise.reject(taskReason),
      () => cleanup.promise,
    ).then(
      (value) => {
        settled = true
        return { status: 'fulfilled', value }
      },
      (reason) => {
        settled = true
        return { status: 'rejected', reason }
      },
    )

    await Promise.resolve()
    await Promise.resolve()
    expect(settled).toBe(false)
    cleanup.resolve()
    await expect(result).resolves.toEqual({
      status: 'rejected',
      reason: taskReason,
    })
    expect(settled).toBe(true)
  })

  it('uses cleanup rejection when the task succeeds', async () => {
    const cleanupReason = { code: 'CLEANUP_FAILED' }
    await expect(
      withCleanup(
        () => 'value',
        () => Promise.reject(cleanupReason),
      ),
    ).rejects.toBe(cleanupReason)
  })

  it('uses cleanup rejection instead of an earlier task failure', async () => {
    const taskReason = new Error('task failed')
    const cleanupReason = new Error('cleanup failed')
    await expect(
      withCleanup(
        () => Promise.reject(taskReason),
        () => Promise.reject(cleanupReason),
      ),
    ).rejects.toBe(cleanupReason)
  })

  it('does not swallow the failure — it rejects rather than resolving', async () => {
    const boom = new Error('must propagate')
    const cleanup = vi.fn()
    let rejected = false
    await withCleanup(() => Promise.reject(boom), cleanup).catch(() => {
      rejected = true
    })
    expect(rejected).toBe(true)
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('runs cleanup exactly once on the failure path', async () => {
    const cleanup = vi.fn()
    await withCleanup(() => {
      throw new Error('boom')
    }, cleanup).catch(() => {})
    expect(cleanup).toHaveBeenCalledTimes(1)
  })
})
