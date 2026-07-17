import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CancelledError, TimeoutError, createJobQueue } from '../src/index.js'
import type { JobContext } from '../src/index.js'

/** A promise whose settlement the test controls. */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Flush microtasks (and any 0ms timers) under fake timers. */
const flush = () => vi.advanceTimersByTimeAsync(0)

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('job queue — normal cases', () => {
  it('runs a job and resolves add() with its result', async () => {
    const queue = createJobQueue()
    await expect(queue.add(async () => 'done')).resolves.toBe('done')
  })

  it('passes a context with attempt number and a live AbortSignal', async () => {
    const queue = createJobQueue()
    const seen: JobContext[] = []
    await queue.add(async (ctx) => {
      seen.push(ctx)
      return null
    })
    expect(seen[0]?.attempt).toBe(1)
    expect(seen[0]?.signal).toBeInstanceOf(AbortSignal)
    expect(seen[0]?.signal.aborted).toBe(false)
  })

  it('never exceeds the concurrency limit under a burst of adds', async () => {
    const queue = createJobQueue({ concurrency: 2 })
    const d1 = deferred<number>()
    const d2 = deferred<number>()
    const d3 = deferred<number>()
    const d4 = deferred<number>()
    let highWater = 0
    queue.on('active', () => {
      highWater = Math.max(highWater, queue.active)
    })

    const p1 = queue.add(() => d1.promise)
    const p2 = queue.add(() => d2.promise)
    const p3 = queue.add(() => d3.promise)
    const p4 = queue.add(() => d4.promise)

    expect(queue.active).toBe(2)
    expect(queue.size).toBe(2)

    d1.resolve(1)
    await flush()
    expect(queue.active).toBe(2) // a queued job took the freed slot
    expect(queue.size).toBe(1)

    d2.resolve(2)
    d3.resolve(3)
    d4.resolve(4)
    await expect(Promise.all([p1, p2, p3, p4])).resolves.toEqual([1, 2, 3, 4])
    expect(highWater).toBe(2)
    expect(queue.active).toBe(0)
    expect(queue.size).toBe(0)
  })

  it('runs higher priority first, FIFO within equal priority, negative last', async () => {
    const queue = createJobQueue()
    const gate = deferred<void>()
    const order: string[] = []
    const job = (label: string) => async () => {
      order.push(label)
      return label
    }

    const blocker = queue.add(() => gate.promise) // occupies the single slot
    const all = [
      queue.add(job('a')), // priority 0
      queue.add(job('b'), { priority: 5 }),
      queue.add(job('c')), // priority 0 — must stay after 'a'
      queue.add(job('d'), { priority: -1 }),
      queue.add(job('e'), { priority: 5 }), // must stay after 'b'
    ]
    expect(queue.size).toBe(5)

    gate.resolve()
    await Promise.all([blocker, ...all])
    expect(order).toEqual(['b', 'e', 'a', 'c', 'd'])
  })

  it('preserves insertion order across many equal-priority jobs (stable)', async () => {
    const queue = createJobQueue()
    const gate = deferred<void>()
    const order: number[] = []
    const blocker = queue.add(() => gate.promise)
    const jobs = Array.from({ length: 10 }, (_, i) =>
      queue.add(async () => {
        order.push(i)
        return i
      }),
    )
    gate.resolve()
    await Promise.all([blocker, ...jobs])
    expect(order).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('pause() stops new jobs from starting; running jobs finish; resume() restarts', async () => {
    const queue = createJobQueue()
    const d = deferred<string>()
    const first = queue.add(() => d.promise)

    queue.pause()
    const secondFn = vi.fn(async () => 'two')
    const second = queue.add(secondFn)
    expect(queue.active).toBe(1)
    expect(queue.size).toBe(1)

    d.resolve('one')
    await expect(first).resolves.toBe('one') // running job finished despite pause
    await flush()
    expect(secondFn).not.toHaveBeenCalled()
    expect(queue.active).toBe(0)

    queue.resume()
    await expect(second).resolves.toBe('two')
  })

  it("emits 'active' before 'completed', and one 'idle' after the drain", async () => {
    const queue = createJobQueue()
    const events: string[] = []
    queue.on('active', ({ id, attempt }) => events.push(`active:${id}:${attempt}`))
    queue.on('completed', ({ id }) => events.push(`completed:${id}`))
    queue.on('idle', () => events.push('idle'))

    await queue.add(async () => 1, { id: 'j1' })
    await queue.onIdle()
    expect(events).toEqual(['active:j1:1', 'completed:j1', 'idle'])
  })

  it("emits a single 'idle' per drain with multiple concurrent jobs", async () => {
    const queue = createJobQueue({ concurrency: 2 })
    let idleCount = 0
    queue.on('idle', () => {
      idleCount += 1
    })
    await Promise.all([queue.add(async () => 1), queue.add(async () => 2), queue.add(async () => 3)])
    await queue.onIdle()
    expect(idleCount).toBe(1)
  })

  it('on() returns an unsubscribe function that stops delivery', async () => {
    const queue = createJobQueue()
    const listener = vi.fn()
    const off = queue.on('completed', listener)
    await queue.add(async () => 1)
    expect(listener).toHaveBeenCalledTimes(1)
    off()
    await queue.add(async () => 2)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('rejects invalid options with RangeError', () => {
    expect(() => createJobQueue({ concurrency: 0 })).toThrow(RangeError)
    expect(() => createJobQueue({ concurrency: 1.5 })).toThrow(RangeError)
    expect(() => createJobQueue({ retries: -1 })).toThrow(RangeError)
    expect(() => createJobQueue({ timeoutMs: 0 })).toThrow(RangeError)
  })
})

describe('job queue — edge cases', () => {
  it('retries with the exact default backoff sequence and typed retry events', async () => {
    const queue = createJobQueue({ retries: 2 })
    const retries: Array<{ attempt: number; delayMs: number }> = []
    const failures: unknown[] = []
    queue.on('retry', ({ attempt, delayMs }) => retries.push({ attempt, delayMs }))
    queue.on('failed', ({ error }) => failures.push(error))

    const fn = vi.fn(async ({ attempt }: JobContext) => {
      throw new Error(`attempt ${attempt} failed`)
    })
    const result = queue.add(fn)
    const rejection = expect(result).rejects.toThrow('attempt 3 failed') // last error wins

    await flush()
    expect(fn).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(99) // backoff #1 = 100ms — not yet
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2)

    await vi.advanceTimersByTimeAsync(199) // backoff #2 = 200ms — not yet
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(3)

    await rejection
    expect(retries).toEqual([
      { attempt: 1, delayMs: 100 },
      { attempt: 2, delayMs: 200 },
    ])
    expect(failures).toHaveLength(1)
    expect(failures[0]).toBeInstanceOf(Error)
  })

  it("emits 'active' for every attempt, in order with 'retry'", async () => {
    const queue = createJobQueue({ retries: 1, backoffMs: () => 50 })
    const events: string[] = []
    queue.on('active', ({ attempt }) => events.push(`active:${attempt}`))
    queue.on('retry', ({ attempt }) => events.push(`retry:${attempt}`))
    queue.on('completed', () => events.push('completed'))

    const result = queue.add(async ({ attempt }) => {
      if (attempt === 1) throw new Error('flaky')
      return 'ok'
    })
    await vi.advanceTimersByTimeAsync(50)
    await expect(result).resolves.toBe('ok')
    expect(events).toEqual(['active:1', 'retry:1', 'active:2', 'completed'])
  })

  it('aborts the signal on timeout and rejects with TimeoutError', async () => {
    const queue = createJobQueue({ timeoutMs: 50 })
    const signals: AbortSignal[] = []
    const result = queue.add(({ signal }) => {
      signals.push(signal)
      return new Promise<never>(() => {}) // ignores the signal entirely
    })
    const rejection = expect(result).rejects.toBeInstanceOf(TimeoutError)

    await vi.advanceTimersByTimeAsync(49)
    expect(signals[0]?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(signals[0]?.aborted).toBe(true)
    await rejection
    expect(queue.active).toBe(0)
  })

  it('a timeout is a retryable failure', async () => {
    const queue = createJobQueue({ timeoutMs: 50, retries: 1, backoffMs: () => 100 })
    const fn = vi.fn(({ attempt }: JobContext) => {
      if (attempt === 1) return new Promise<string>(() => {}) // hangs → times out
      return Promise.resolve('recovered')
    })
    const result = queue.add(fn)
    await vi.advanceTimersByTimeAsync(50) // attempt 1 times out
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(100) // backoff, then attempt 2
    await expect(result).resolves.toBe('recovered')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('a retry whose backoff expires while paused does not start until resume()', async () => {
    const queue = createJobQueue({ retries: 1, backoffMs: () => 100 })
    const fn = vi.fn(async ({ attempt }: JobContext) => {
      if (attempt === 1) throw new Error('flaky')
      return 'ok'
    })
    const result = queue.add(fn)
    await flush() // attempt 1 failed; backoff timer armed
    expect(fn).toHaveBeenCalledTimes(1)

    queue.pause()
    await vi.advanceTimersByTimeAsync(100) // backoff expired while paused
    expect(fn).toHaveBeenCalledTimes(1) // retry must NOT have started
    expect(queue.active).toBe(1) // the job still holds its slot

    queue.resume()
    await expect(result).resolves.toBe('ok')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('onIdle() resolves only after in-flight retries settle', async () => {
    const queue = createJobQueue({ retries: 1, backoffMs: () => 500 })
    let idle = false
    const result = queue.add(async ({ attempt }) => {
      if (attempt === 1) throw new Error('flaky')
      return 'ok'
    })
    const idleSeen = queue.onIdle().then(() => {
      idle = true
    })

    await flush() // attempt 1 failed; queue LOOKS empty but is not idle
    expect(queue.size).toBe(0)
    expect(idle).toBe(false)

    await vi.advanceTimersByTimeAsync(499)
    expect(idle).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    await expect(result).resolves.toBe('ok')
    await idleSeen
    expect(idle).toBe(true)
  })

  it('clear() rejects queued jobs with CancelledError and leaves running jobs alone', async () => {
    const queue = createJobQueue()
    const d = deferred<string>()
    const running = queue.add(() => d.promise)
    const queuedA = queue.add(async () => 'never a')
    const queuedB = queue.add(async () => 'never b')
    const rejA = expect(queuedA).rejects.toBeInstanceOf(CancelledError)
    const rejB = expect(queuedB).rejects.toBeInstanceOf(CancelledError)

    queue.clear()
    await rejA
    await rejB
    expect(queue.size).toBe(0)
    expect(queue.active).toBe(1)

    d.resolve('survivor')
    await expect(running).resolves.toBe('survivor')
  })

  it("clear() during pause stays consistent; resume() over the empty queue emits 'idle'", async () => {
    const queue = createJobQueue()
    const d = deferred<number>()
    let idleCount = 0
    queue.on('idle', () => {
      idleCount += 1
    })

    const running = queue.add(() => d.promise)
    queue.pause()
    const queued = queue.add(async () => 99)
    const rejection = expect(queued).rejects.toBeInstanceOf(CancelledError)

    queue.clear()
    await rejection
    expect(queue.size).toBe(0)

    d.resolve(7)
    await expect(running).resolves.toBe(7)
    await flush()
    expect(idleCount).toBe(0) // paused ⇒ not idle, even though drained

    const idleAfterResume = queue.onIdle()
    queue.resume()
    await idleAfterResume
    expect(idleCount).toBe(1)

    // The queue is still fully usable after the pause/clear/resume cycle.
    await expect(queue.add(async () => 'after')).resolves.toBe('after')
  })

  it("add() from inside a 'completed' listener runs the new job and idles once", async () => {
    const queue = createJobQueue()
    const order: string[] = []
    queue.on('completed', ({ id }) => {
      order.push(`completed:${id}`)
      if (id === 'first') {
        void queue.add(
          async () => {
            order.push('second:ran')
            return 2
          },
          { id: 'second' },
        )
      }
    })
    queue.on('idle', () => order.push('idle'))

    await queue.add(async () => 1, { id: 'first' })
    await queue.onIdle()
    expect(order).toEqual(['completed:first', 'second:ran', 'completed:second', 'idle'])
  })

  it('onIdle() on a fresh queue with zero jobs resolves immediately', async () => {
    const queue = createJobQueue()
    await expect(queue.onIdle()).resolves.toBeUndefined()
  })

  it('a synchronously-throwing job rejects add() and is retryable', async () => {
    const queue = createJobQueue({ retries: 1, backoffMs: () => 100 })
    let calls = 0
    const result = queue.add(() => {
      calls += 1
      if (calls === 1) throw new Error('sync boom')
      return Promise.resolve('ok')
    })
    await flush()
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(100)
    await expect(result).resolves.toBe('ok')
    expect(calls).toBe(2)
  })

  it('a synchronous throw with no retries rejects with that error', async () => {
    const queue = createJobQueue()
    const boom = new Error('sync boom')
    await expect(
      queue.add(() => {
        throw boom
      }),
    ).rejects.toBe(boom)
    expect(queue.active).toBe(0)
  })

  it('duplicate ids are allowed — id only correlates events', async () => {
    const queue = createJobQueue()
    const completedIds: Array<string | undefined> = []
    queue.on('completed', ({ id }) => completedIds.push(id))
    const results = await Promise.all([
      queue.add(async () => 1, { id: 'dup' }),
      queue.add(async () => 2, { id: 'dup' }),
      queue.add(async () => 3), // no id at all
    ])
    expect(results).toEqual([1, 2, 3])
    expect(completedIds).toEqual(['dup', 'dup', undefined])
  })
})
