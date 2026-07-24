import { describe, expect, it, vi } from 'vitest'
import { flow, pipe, pipeAsync } from '#ex/senior/08-typed-compose'

describe('typed-compose — normal cases', () => {
  it('pipe applies functions left-to-right', () => {
    const result = pipe(
      '  hello  ',
      (s) => s.trim(),
      (s) => s.length,
      (n) => n * 2,
    )
    expect(result).toBe(10)
  })

  it('pipe with no functions returns the value unchanged', () => {
    const obj = { a: 1 }
    expect(pipe(obj)).toBe(obj)
    expect(pipe(42)).toBe(42)
  })

  it('pipe threads a single function', () => {
    expect(pipe(5, (n) => n + 1)).toBe(6)
  })

  it('flow returns a reusable left-to-right composition', () => {
    const process = flow(
      (s: string) => s.split(','),
      (parts) => parts.map(Number),
      (nums: number[]) => nums.reduce((a: number, b: number) => a + b, 0),
    )
    expect(process('1,2,3')).toBe(6)
    expect(process('10,20')).toBe(30)
  })

  it('flow preserves the first function’s multiple arguments', () => {
    const add3 = flow(
      (a: number, b: number, c: number) => a + b + c,
      (sum) => sum * 2,
    )
    expect(add3(1, 2, 3)).toBe(12)
  })

  it('flow with no functions is the identity function', () => {
    const id = flow()
    expect(id(99)).toBe(99)
    const obj = {}
    expect(id(obj)).toBe(obj)
  })

  it('pipeAsync runs sync-and-async steps in order', async () => {
    const result = await pipeAsync(
      2,
      (n) => n + 1,
      async (n) => n * 10,
      (n) => `= ${n}`,
    )
    expect(result).toBe('= 30')
  })

  it('pipeAsync with no functions resolves to the value', async () => {
    await expect(pipeAsync(7)).resolves.toBe(7)
  })

  it('pipeAsync awaits an initial promise value', async () => {
    await expect(
      pipeAsync(Promise.resolve(3), (n) => n * 2),
    ).resolves.toBe(6)
  })
})

describe('typed-compose — edge cases', () => {
  it('pipeAsync preserves ordering strictly (no parallel interleave)', async () => {
    const log: string[] = []
    const step = (label: string, ms: number) => async (n: number) => {
      await new Promise((resolve) => setTimeout(resolve, ms))
      log.push(label)
      return n + 1
    }
    // Earlier step is slower — sequential execution must still keep order.
    await pipeAsync(0, step('a', 20), step('b', 5), step('c', 1))
    expect(log).toEqual(['a', 'b', 'c'])
  })

  it('pipeAsync short-circuits on a rejecting step', async () => {
    const after = vi.fn((n: number) => n)
    const promise = pipeAsync(
      1,
      (n) => n + 1,
      async () => {
        throw new Error('boom')
      },
      after,
    )
    await expect(promise).rejects.toThrow('boom')
    expect(after).not.toHaveBeenCalled()
  })

  it('pipeAsync propagates a synchronous throw from a step', async () => {
    await expect(
      pipeAsync(1, () => {
        throw new Error('sync-fail')
      }),
    ).rejects.toThrow('sync-fail')
  })

  it('pipeAsync always returns a promise even when the last step is sync', async () => {
    const returned = pipeAsync(1, (n) => n + 1)
    expect(returned).toBeInstanceOf(Promise)
    await expect(returned).resolves.toBe(2)
  })

  it('pipe handles the full 8-function chain', () => {
    const result = pipe(
      1,
      (n) => n + 1,
      (n) => n + 1,
      (n) => n + 1,
      (n) => n + 1,
      (n) => n + 1,
      (n) => n + 1,
      (n) => n + 1,
      (n) => n + 1,
    )
    expect(result).toBe(9)
  })

  it('flow does not invoke functions until the composed fn is called', () => {
    const spy = vi.fn((n: number) => n + 1)
    const composed = flow(spy)
    expect(spy).not.toHaveBeenCalled()
    expect(composed(1)).toBe(2)
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
