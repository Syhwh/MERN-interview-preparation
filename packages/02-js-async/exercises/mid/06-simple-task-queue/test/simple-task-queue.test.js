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

describe('TaskQueue — normal cases', () => {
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
    expect(order).toEqual(['start:a', 'end:a', 'start:b', 'end:b', 'start:c', 'end:c'])
  })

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
})

describe('TaskQueue — edge cases', () => {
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
})
