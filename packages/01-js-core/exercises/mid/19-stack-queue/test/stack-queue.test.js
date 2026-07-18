import { describe, expect, it } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { MinStack, Queue, Stack } from '../src/index.js'

describe('Stack — correctness', () => {
  it('push/pop follows LIFO order across several values', () => {
    const s = new Stack()
    s.push(1)
    s.push(2)
    s.push(3)
    expect(s.pop()).toBe(3)
    expect(s.pop()).toBe(2)
    expect(s.pop()).toBe(1)
    expect(s.size).toBe(0)
  })

  it('peek returns the top without removing it (idempotent read)', () => {
    const s = new Stack()
    s.push('a')
    s.push('b')
    expect(s.peek()).toBe('b')
    expect(s.peek()).toBe('b')
    expect(s.size).toBe(2)
  })

  it('tracks size and isEmpty across mutations', () => {
    const s = new Stack()
    expect(s.isEmpty()).toBe(true)
    s.push(1)
    expect(s.isEmpty()).toBe(false)
    expect(s.size).toBe(1)
    s.pop()
    expect(s.isEmpty()).toBe(true)
    expect(s.size).toBe(0)
  })
})

describe('Stack — empty & tricky values', () => {
  it('pop/peek on an empty stack return undefined (no throw)', () => {
    const s = new Stack()
    expect(s.pop()).toBeUndefined()
    expect(s.peek()).toBeUndefined()
    expect(s.size).toBe(0)
  })

  it('stores any value, including a stored undefined (size distinguishes empty)', () => {
    const s = new Stack()
    s.push(undefined)
    expect(s.size).toBe(1)
    expect(s.isEmpty()).toBe(false)
    expect(s.pop()).toBeUndefined()
    expect(s.size).toBe(0)
  })

  it('does not clone or mutate stored values', () => {
    const obj = deepFreeze({ id: 1 })
    const s = new Stack()
    s.push(obj)
    expect(s.peek()).toBe(obj)
    expect(s.pop()).toBe(obj)
  })
})

describe('Queue — correctness', () => {
  it('enqueue/dequeue follows FIFO order across several values', () => {
    const q = new Queue()
    q.enqueue('a')
    q.enqueue('b')
    q.enqueue('c')
    expect(q.dequeue()).toBe('a')
    expect(q.dequeue()).toBe('b')
    expect(q.dequeue()).toBe('c')
    expect(q.isEmpty()).toBe(true)
  })

  it('peek returns the front without removing it', () => {
    const q = new Queue()
    q.enqueue(1)
    q.enqueue(2)
    expect(q.peek()).toBe(1)
    expect(q.peek()).toBe(1)
    expect(q.size).toBe(2)
  })

  it('handles interleaved enqueue/dequeue correctly', () => {
    const q = new Queue()
    q.enqueue(1)
    q.enqueue(2)
    expect(q.dequeue()).toBe(1)
    q.enqueue(3)
    q.enqueue(4)
    expect(q.dequeue()).toBe(2)
    expect(q.dequeue()).toBe(3)
    expect(q.dequeue()).toBe(4)
    expect(q.isEmpty()).toBe(true)
  })
})

describe('Queue — empty & tricky values', () => {
  it('dequeue/peek on an empty queue return undefined (no throw)', () => {
    const q = new Queue()
    expect(q.dequeue()).toBeUndefined()
    expect(q.peek()).toBeUndefined()
    expect(q.isEmpty()).toBe(true)
    expect(q.size).toBe(0)
  })

  it('stores a stored undefined (size distinguishes empty)', () => {
    const q = new Queue()
    q.enqueue(undefined)
    expect(q.size).toBe(1)
    expect(q.isEmpty()).toBe(false)
    expect(q.dequeue()).toBeUndefined()
    expect(q.size).toBe(0)
  })
})

describe('Queue — amortized O(1) dequeue at scale (performance)', () => {
  // A queue built on Array.prototype.shift() is O(n) per dequeue → O(n^2) total,
  // which times out here. A two-stack / head-index queue stays linear overall.
  const N = 200_000

  it('drains a large batch in FIFO order without going quadratic', () => {
    const q = new Queue()
    for (let i = 0; i < N; i++) q.enqueue(i)
    expect(q.size).toBe(N)
    for (let i = 0; i < N; i++) {
      expect(q.dequeue()).toBe(i)
    }
    expect(q.isEmpty()).toBe(true)
  })

  it('stays correct and amortized through many alternating operations', () => {
    const q = new Queue()
    const out = []
    for (let i = 0; i < 100_000; i++) q.enqueue(i)
    for (let i = 0; i < 50_000; i++) out.push(q.dequeue())
    for (let i = 100_000; i < 150_000; i++) q.enqueue(i)
    while (!q.isEmpty()) out.push(q.dequeue())
    expect(out).toEqual([...Array(150_000).keys()])
    expect(q.size).toBe(0)
  })
})

describe('MinStack — correctness', () => {
  it('behaves as a stack and reports the running minimum', () => {
    const m = new MinStack()
    m.push(3)
    m.push(1)
    m.push(2)
    expect(m.getMin()).toBe(1)
    expect(m.peek()).toBe(2)
    expect(m.pop()).toBe(2)
    expect(m.getMin()).toBe(1)
    expect(m.pop()).toBe(1)
    expect(m.getMin()).toBe(3)
    expect(m.size).toBe(1)
  })

  it('getMin tracks the new minimum as smaller values are pushed and popped', () => {
    const m = new MinStack()
    m.push(5)
    expect(m.getMin()).toBe(5)
    m.push(3)
    expect(m.getMin()).toBe(3)
    m.push(4)
    expect(m.getMin()).toBe(3)
    m.pop() // remove 4
    expect(m.getMin()).toBe(3)
    m.pop() // remove 3
    expect(m.getMin()).toBe(5)
  })

  it('handles negative values as the minimum', () => {
    const m = new MinStack()
    m.push(0)
    m.push(-5)
    m.push(-2)
    expect(m.getMin()).toBe(-5)
    m.pop()
    expect(m.getMin()).toBe(-5)
  })
})

describe('MinStack — empty & duplicate minima', () => {
  it('pop/peek/getMin on an empty MinStack return undefined', () => {
    const m = new MinStack()
    expect(m.pop()).toBeUndefined()
    expect(m.peek()).toBeUndefined()
    expect(m.getMin()).toBeUndefined()
    expect(m.size).toBe(0)
  })

  it('handles duplicate minima: popping one copy keeps the min correct', () => {
    const m = new MinStack()
    m.push(2)
    m.push(1)
    m.push(1)
    expect(m.getMin()).toBe(1)
    m.pop() // remove one of the two 1s
    expect(m.getMin()).toBe(1)
    m.pop() // remove the other 1
    expect(m.getMin()).toBe(2)
  })
})

describe('MinStack — O(1) getMin at scale (performance)', () => {
  // getMin that scans the contents would be O(n) per call → O(n^2) over the run.
  // A parallel min-so-far stack keeps every getMin a single O(1) read.
  const N = 200_000

  it('reports the running minimum in O(1) while descending, then ascending', () => {
    const m = new MinStack()
    for (let i = N; i >= 1; i--) {
      m.push(i)
      expect(m.getMin()).toBe(i) // each new value is the smaller one
    }
    for (let i = 1; i <= N; i++) {
      expect(m.getMin()).toBe(i) // minimum climbs back as we unwind
      m.pop()
    }
    expect(m.size).toBe(0)
    expect(m.getMin()).toBeUndefined()
  })
})
