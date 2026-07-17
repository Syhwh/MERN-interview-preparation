import { describe, expect, it } from 'vitest'
import { MinStack, Queue, Stack } from '../src/index.js'

describe('Stack — normal cases', () => {
  it('push/pop follows LIFO order', () => {
    const s = new Stack()
    s.push(1)
    s.push(2)
    s.push(3)
    expect(s.pop()).toBe(3)
    expect(s.pop()).toBe(2)
    expect(s.pop()).toBe(1)
  })

  it('peek returns the top without removing it', () => {
    const s = new Stack()
    s.push('a')
    s.push('b')
    expect(s.peek()).toBe('b')
    expect(s.size).toBe(2)
  })

  it('tracks size and isEmpty', () => {
    const s = new Stack()
    expect(s.isEmpty()).toBe(true)
    s.push(1)
    expect(s.isEmpty()).toBe(false)
    expect(s.size).toBe(1)
  })
})

describe('Queue — normal cases', () => {
  it('enqueue/dequeue follows FIFO order', () => {
    const q = new Queue()
    q.enqueue('a')
    q.enqueue('b')
    q.enqueue('c')
    expect(q.dequeue()).toBe('a')
    expect(q.dequeue()).toBe('b')
    expect(q.dequeue()).toBe('c')
  })

  it('peek returns the front without removing it', () => {
    const q = new Queue()
    q.enqueue(1)
    q.enqueue(2)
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

describe('MinStack — normal cases', () => {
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
  })
})

describe('Stack — edge cases', () => {
  it('pop/peek on an empty stack return undefined', () => {
    const s = new Stack()
    expect(s.pop()).toBeUndefined()
    expect(s.peek()).toBeUndefined()
    expect(s.size).toBe(0)
  })

  it('size and isEmpty recover after emptying', () => {
    const s = new Stack()
    s.push(1)
    s.pop()
    expect(s.isEmpty()).toBe(true)
    expect(s.size).toBe(0)
  })
})

describe('Queue — edge cases', () => {
  it('dequeue/peek on an empty queue return undefined', () => {
    const q = new Queue()
    expect(q.dequeue()).toBeUndefined()
    expect(q.peek()).toBeUndefined()
    expect(q.isEmpty()).toBe(true)
  })

  it('stays correct through many alternating operations', () => {
    const q = new Queue()
    const out = []
    for (let i = 0; i < 100; i++) q.enqueue(i)
    for (let i = 0; i < 50; i++) out.push(q.dequeue())
    for (let i = 100; i < 150; i++) q.enqueue(i)
    while (!q.isEmpty()) out.push(q.dequeue())
    expect(out).toEqual([...Array(150).keys()])
    expect(q.size).toBe(0)
  })
})

describe('MinStack — edge cases', () => {
  it('pop/peek/getMin on an empty MinStack return undefined', () => {
    const m = new MinStack()
    expect(m.pop()).toBeUndefined()
    expect(m.peek()).toBeUndefined()
    expect(m.getMin()).toBeUndefined()
  })

  it('handles duplicate minima correctly', () => {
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

  it('getMin tracks the new minimum as smaller values are pushed', () => {
    const m = new MinStack()
    m.push(5)
    expect(m.getMin()).toBe(5)
    m.push(3)
    expect(m.getMin()).toBe(3)
    m.push(4)
    expect(m.getMin()).toBe(3)
    m.pop()
    m.pop()
    expect(m.getMin()).toBe(5)
  })
})
