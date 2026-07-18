import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TaskQueue } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** Resolve with `value` after `ms` fake milliseconds. */
function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

/** Reject with `err` after `ms` fake milliseconds. */
function delayReject(ms, err) {
  return new Promise((_resolve, reject) => setTimeout(() => reject(err), ms))
}

/**
 * Build a task that tracks concurrency into the shared `state` high-water counter.
 * A concurrency-1 queue must never let `state.max` climb above 1.
 */
function tracked(state, ms, value) {
  return () => {
    state.active++
    state.max = Math.max(state.max, state.active)
    return delay(ms, value).then((v) => {
      state.active--
      return v
    })
  }
}

describe('TaskQueue — sequential correctness', () => {
  it('resolves each add() with its own task result', async () => {
    const q = new TaskQueue()
    const p1 = q.add(() => delay(10, 'a'))
    const p2 = q.add(() => delay(10, 'b'))
    await vi.advanceTimersByTimeAsync(20)
    await expect(p1).resolves.toBe('a')
    await expect(p2).resolves.toBe('b')
  })

  it('runs tasks strictly one at a time in FIFO order', async () => {
    const q = new TaskQueue()
    const order = []
    const make = (id) => () => {
      order.push(`start:${id}`)
      return delay(10, id).then((v) => {
        order.push(`end:${id}`)
        return v
      })
    }
    q.add(make('a'))
    q.add(make('b'))
    q.add(make('c'))
    await vi.advanceTimersByTimeAsync(30)
    expect(order).toEqual([
      'start:a',
      'end:a',
      'start:b',
      'end:b',
      'start:c',
      'end:c',
    ])
  })

  it('never runs more than one task at a time (concurrency stays 1)', async () => {
    const q = new TaskQueue()
    const state = { active: 0, max: 0 }
    q.add(tracked(state, 10, 'a'))
    q.add(tracked(state, 10, 'b'))
    q.add(tracked(state, 10, 'c'))
    await vi.advanceTimersByTimeAsync(40)
    expect(state.max).toBe(1)
  })

  it('resolves a plain (non-promise) value task', async () => {
    const q = new TaskQueue()
    await expect(q.add(() => 42)).resolves.toBe(42)
  })

  it('preserves arrival order across a longer run', async () => {
    const q = new TaskQueue()
    const ps = [1, 2, 3, 4, 5, 6].map((n) => q.add(() => delay(10, n)))
    await vi.advanceTimersByTimeAsync(60)
    await expect(Promise.all(ps)).resolves.toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('TaskQueue — failure isolation', () => {
  it('a rejected task rejects only its own promise and the queue keeps running', async () => {
    const q = new TaskQueue()
    const p1 = q.add(() => delay(10, 'first'))
    const p2 = q.add(() => delayReject(10, new Error('boom')))
    const p3 = q.add(() => delay(10, 'third'))
    // Attach the rejection handler now, before timers advance and p2 settles.
    const p2Result = p2.catch((e) => e)
    await vi.advanceTimersByTimeAsync(30)
    await expect(p1).resolves.toBe('first')
    await expect(p3).resolves.toBe('third')
    const err = await p2Result
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('boom')
  })

  it('treats a synchronous throw in a task like a rejection (still isolated)', async () => {
    const q = new TaskQueue()
    const order = []
    const p1 = q.add(() => {
      throw new Error('sync boom')
    })
    const p1Result = p1.catch((e) => e)
    const p2 = q.add(() =>
      delay(10, 'ok').then((v) => {
        order.push('b')
        return v
      }),
    )
    await vi.advanceTimersByTimeAsync(10)
    const err = await p1Result
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('sync boom')
    await expect(p2).resolves.toBe('ok')
    expect(order).toEqual(['b']) // the queue kept draining after the throw
  })

  it('a mid-queue rejection does not drop or reorder the surviving tasks', async () => {
    const q = new TaskQueue()
    const order = []
    const ok = (id) => () =>
      delay(10, id).then((v) => {
        order.push(id)
        return v
      })
    const bad = (id) => () =>
      delayReject(10, new Error(id)).catch((e) => {
        throw e
      })
    const p1 = q.add(ok('a'))
    const p2 = q.add(bad('x'))
    const p3 = q.add(ok('b'))
    const p2Result = p2.catch((e) => e)
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all([p1, p3, p2Result])
    expect(order).toEqual(['a', 'b'])
  })
})

describe('TaskQueue — size accounting', () => {
  it('size counts the running task plus queued tasks', async () => {
    const q = new TaskQueue()
    q.add(() => delay(10, 'a'))
    q.add(() => delay(10, 'b'))
    q.add(() => delay(10, 'c'))
    // One running (a) + two queued (b, c).
    expect(q.size).toBe(3)
    await vi.advanceTimersByTimeAsync(10)
    expect(q.size).toBe(2)
    await vi.advanceTimersByTimeAsync(20)
    expect(q.size).toBe(0)
  })

  it('size returns to 0 after the queue drains, even when a task rejected', async () => {
    const q = new TaskQueue()
    const p1 = q.add(() => delayReject(10, new Error('boom')))
    const p2 = q.add(() => delay(10, 'ok'))
    p1.catch(() => {})
    expect(q.size).toBe(2)
    await vi.advanceTimersByTimeAsync(20)
    await p2
    expect(q.size).toBe(0)
  })
})

describe('TaskQueue — onIdle semantics', () => {
  it('onIdle() resolves once the queue drains', async () => {
    const q = new TaskQueue()
    let idle = false
    q.add(() => delay(10, 'a'))
    q.add(() => delay(10, 'b'))
    q.onIdle().then(() => {
      idle = true
    })
    await vi.advanceTimersByTimeAsync(10)
    expect(idle).toBe(false) // still one task to go
    await vi.advanceTimersByTimeAsync(10)
    await Promise.resolve()
    expect(idle).toBe(true)
    expect(q.size).toBe(0)
  })

  it('onIdle() on an empty queue resolves immediately', async () => {
    const q = new TaskQueue()
    await expect(q.onIdle()).resolves.toBeUndefined()
  })

  it('onIdle() resolves even when the draining task rejects', async () => {
    const q = new TaskQueue()
    let idle = false
    const p = q.add(() => delayReject(10, new Error('boom')))
    p.catch(() => {})
    q.onIdle().then(() => {
      idle = true
    })
    await vi.advanceTimersByTimeAsync(10)
    await Promise.resolve()
    expect(idle).toBe(true)
    expect(q.size).toBe(0)
  })

  it('all pending onIdle() waiters resolve on the same drain', async () => {
    const q = new TaskQueue()
    const resolved = []
    q.add(() => delay(10, 'a'))
    q.onIdle().then(() => resolved.push(1))
    q.onIdle().then(() => resolved.push(2))
    await vi.advanceTimersByTimeAsync(10)
    await Promise.resolve()
    expect(resolved.sort()).toEqual([1, 2])
  })

  it('re-arms across drain cycles — the queue is reusable', async () => {
    const q = new TaskQueue()
    q.add(() => delay(10, 'a'))
    const idle1 = q.onIdle()
    await vi.advanceTimersByTimeAsync(10)
    await idle1
    expect(q.size).toBe(0)

    // A second wave on the same queue resolves a fresh onIdle().
    const p = q.add(() => delay(10, 'b'))
    expect(q.size).toBe(1)
    const idle2 = q.onIdle()
    await vi.advanceTimersByTimeAsync(10)
    await idle2
    await expect(p).resolves.toBe('b')
    expect(q.size).toBe(0)
  })

  it('a task enqueued from within an onIdle() callback still runs', async () => {
    const q = new TaskQueue()
    const order = []
    q.add(() =>
      delay(10, 'a').then((v) => {
        order.push('a')
        return v
      }),
    )
    q.onIdle().then(() => {
      q.add(() =>
        delay(10, 'b').then((v) => {
          order.push('b')
          return v
        }),
      )
    })
    await vi.advanceTimersByTimeAsync(10) // a finishes, onIdle fires, enqueues b
    await vi.advanceTimersByTimeAsync(10) // b runs on the re-armed drain loop
    await vi.advanceTimersByTimeAsync(0)
    expect(order).toEqual(['a', 'b'])
  })
})

describe('TaskQueue — added while running', () => {
  it('tasks added while one is running are enqueued and run after it', async () => {
    const q = new TaskQueue()
    const order = []
    const p1 = q.add(() =>
      delay(10, 'a').then((v) => {
        order.push('a')
        return v
      }),
    )
    // Add while the first task is mid-flight.
    await vi.advanceTimersByTimeAsync(5)
    const p2 = q.add(() =>
      delay(10, 'b').then((v) => {
        order.push('b')
        return v
      }),
    )
    await vi.advanceTimersByTimeAsync(25)
    await Promise.all([p1, p2])
    expect(order).toEqual(['a', 'b'])
  })
})
