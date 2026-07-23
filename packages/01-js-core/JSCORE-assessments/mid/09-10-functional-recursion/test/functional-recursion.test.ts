/**
 * Evaluator-owned tests for assessment 09–10.
 * Do not edit these tests while completing the assessment.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  collectTreeWhere,
  createCachedPipeline,
  reduceNestedNumbers,
} from '../src/index'

describe('createCachedPipeline', () => {
  it('does not invoke steps during configuration and runs them left to right', () => {
    const events: string[] = []
    const first = vi.fn((value: number) => {
      events.push(`first:${value}`)
      return value + 2
    })
    const second = vi.fn((value: number) => {
      events.push(`second:${value}`)
      return value * 3
    })

    const process = createCachedPipeline(first, second)

    expect(events).toEqual([])
    expect(process(4)).toBe(18)
    expect(events).toEqual(['first:4', 'second:6'])
  })

  it('returns an identity function when there are no steps', () => {
    const object = { id: 1 }
    const identity = createCachedPipeline()

    expect(identity(object)).toBe(object)
    expect(identity(undefined)).toBeUndefined()
  })

  it('caches the successful final result by original input', () => {
    const result = { transformed: true }
    const step = vi.fn((_input: string) => result)
    const process = createCachedPipeline(step)

    expect(process('same')).toBe(result)
    expect(process('same')).toBe(result)
    expect(step).toHaveBeenCalledOnce()
  })

  it('distinguishes object keys by reference identity', () => {
    const step = vi.fn((input: { id: number }) => ({ seen: input.id }))
    const process = createCachedPipeline(step)
    const first = { id: 1 }
    const equalButDifferent = { id: 1 }

    const firstResult = process(first)
    expect(process(first)).toBe(firstResult)
    expect(process(equalButDifferent)).not.toBe(firstResult)
    expect(step).toHaveBeenCalledTimes(2)
  })

  it('caches undefined and other falsy successful results', () => {
    const undefinedStep = vi.fn((_value: string) => undefined)
    const zeroStep = vi.fn((_value: string) => 0)
    const undefinedPipeline = createCachedPipeline(undefinedStep)
    const zeroPipeline = createCachedPipeline(zeroStep)

    expect(undefinedPipeline('key')).toBeUndefined()
    expect(undefinedPipeline('key')).toBeUndefined()
    expect(zeroPipeline('key')).toBe(0)
    expect(zeroPipeline('key')).toBe(0)
    expect(undefinedStep).toHaveBeenCalledOnce()
    expect(zeroStep).toHaveBeenCalledOnce()
  })

  it('does not cache a failed attempt', () => {
    let attempts = 0
    const process = createCachedPipeline((value: number) => {
      attempts += 1
      if (attempts === 1) throw new Error('temporary')
      return value * 2
    })

    expect(() => process(5)).toThrow('temporary')
    expect(process(5)).toBe(10)
    expect(process(5)).toBe(10)
    expect(attempts).toBe(2)
  })

  it('gives each configured pipeline an independent cache', () => {
    const step = vi.fn((value: number) => value + 1)
    const first = createCachedPipeline(step)
    const second = createCachedPipeline(step)

    expect(first(1)).toBe(2)
    expect(first(1)).toBe(2)
    expect(second(1)).toBe(2)
    expect(step).toHaveBeenCalledTimes(2)
  })
})

describe('reduceNestedNumbers', () => {
  it('threads one accumulator through nested arrays in depth-first order', () => {
    const result = reduceNestedNumbers(
      [1, [2, [3]], 4],
      (values, value) => [...values, value],
      [] as number[],
    )

    expect(result).toEqual([1, 2, 3, 4])
  })

  it('supports accumulator types other than number', () => {
    expect(
      reduceNestedNumbers([1, [2, 3]], (text, value) => `${text}${value}`, ''),
    ).toBe('123')
  })

  it('calls the reducer exactly once per finite number', () => {
    const reducer = vi.fn((total: number, value: number) => total + value)

    expect(reduceNestedNumbers([1, [2, 3], 4], reducer, 0)).toBe(10)
    expect(reducer).toHaveBeenCalledTimes(4)
    expect(reducer.mock.calls.map(([, value]) => value)).toEqual([1, 2, 3, 4])
  })

  it('ignores invalid leaves without erasing the existing accumulator', () => {
    const typed = new Uint8Array([8, 9])
    const input = [
      1.5,
      '2',
      false,
      null,
      NaN,
      Infinity,
      -Infinity,
      { value: 100 },
      typed,
      [-2, 4],
    ]

    expect(reduceNestedNumbers(input, (sum, value) => sum + value, 0)).toBe(3.5)
  })

  it('returns the exact initial reference when no finite numbers exist', () => {
    const initial = { count: 0 }
    const result = reduceNestedNumbers(['1', NaN, [], {}], () => ({ count: 99 }), initial)

    expect(result).toBe(initial)
  })

  it('skips array holes and does not mutate frozen input', () => {
    const inner = Object.freeze([2, , 3])
    const input = Object.freeze([1, inner]) as unknown as unknown[]

    expect(reduceNestedNumbers(input, (sum, value) => sum + value, 0)).toBe(6)
    expect(inner).toHaveLength(3)
  })

  it('throws for direct and indirect circular arrays', () => {
    const direct: unknown[] = []
    direct.push(direct)

    const parent: unknown[] = []
    const child: unknown[] = [parent]
    parent.push(child)

    expect(() => reduceNestedNumbers(direct, (sum, value) => sum + value, 0)).toThrow(
      /circular/i,
    )
    expect(() => reduceNestedNumbers(parent, (sum, value) => sum + value, 0)).toThrow(
      TypeError,
    )
  })

  it('processes a shared nested array once per occurrence', () => {
    const shared = [2, 3]
    expect(
      reduceNestedNumbers([shared, shared], (sum, value) => sum + value, 0),
    ).toBe(10)
  })
})

describe('collectTreeWhere', () => {
  it('collects matching original nodes in pre-order', () => {
    const first = { id: 'first', keep: true }
    const nested = { id: 'nested', keep: true }
    const group = { id: 'group', children: [nested] }
    const root = { id: 'root', keep: true, children: [first, group] }

    const result = collectTreeWhere(root, (node) => node.keep)

    expect(result).toEqual([root, first, nested])
    expect(result[0]).toBe(root)
    expect(result[1]).toBe(first)
    expect(result[2]).toBe(nested)
  })

  it('continues into descendants when a parent does not match', () => {
    const child = { id: 'child', include: true }
    const root = { id: 'root', include: false, children: [child] }

    expect(collectTreeWhere(root, (node) => node.include)).toEqual([child])
  })

  it('calls the predicate exactly once per visited occurrence in traversal order', () => {
    const seen: string[] = []
    const tree = {
      id: 'a',
      children: [{ id: 'b' }, { id: 'c', children: [{ id: 'd' }] }],
    }

    expect(
      collectTreeWhere(tree, (node) => {
        seen.push(node.id)
        return false
      }),
    ).toEqual([])
    expect(seen).toEqual(['a', 'b', 'c', 'd'])
  })

  it('uses a custom childrenKey at every depth', () => {
    const tree = {
      name: 'root',
      items: [{ name: 'one' }, { name: 'group', items: [{ name: 'two' }] }],
    }

    expect(
      collectTreeWhere(tree, () => true, 'items').map((node) => node.name),
    ).toEqual(['root', 'one', 'group', 'two'])
  })

  it('ignores inherited children without reading through the prototype chain', () => {
    const prototype = {}
    Object.defineProperty(prototype, 'children', {
      get() {
        throw new Error('inherited getter was read')
      },
    })
    const node = Object.create(prototype)
    node.id = 'leaf'

    expect(collectTreeWhere(node, () => true)).toEqual([node])
  })

  it('accepts missing, nullish, and empty children as leaves', () => {
    const missing = { id: 'missing' }
    const nulled = { id: 'null', children: null }
    const undef = { id: 'undefined', children: undefined }
    const empty = { id: 'empty', children: [] }

    expect(collectTreeWhere(missing, () => true)).toEqual([missing])
    expect(collectTreeWhere(nulled, () => true)).toEqual([nulled])
    expect(collectTreeWhere(undef, () => true)).toEqual([undef])
    expect(collectTreeWhere(empty, () => true)).toEqual([empty])
  })

  it('rejects malformed non-array children values', () => {
    for (const children of ['', 'ab', false, 0, { 0: {} }]) {
      expect(() => collectTreeWhere({ children }, () => true)).toThrow(TypeError)
    }
  })

  it('throws for direct and indirect cycles', () => {
    const direct: Record<string, any> = { children: [] }
    direct.children.push(direct)

    const parent: Record<string, any> = { children: [] }
    const child = { children: [parent] }
    parent.children.push(child)

    expect(() => collectTreeWhere(direct, () => true)).toThrow(/circular/i)
    expect(() => collectTreeWhere(parent, () => true)).toThrow(TypeError)
  })

  it('allows a shared node and visits it once per occurrence', () => {
    const shared = { id: 'shared', include: true }
    const root = { id: 'root', children: [shared, shared] }
    const predicate = vi.fn((node: Record<string, any>) => node.include)

    expect(collectTreeWhere(root, predicate)).toEqual([shared, shared])
    expect(predicate).toHaveBeenCalledTimes(3)
  })

  it('does not mutate a frozen tree', () => {
    const child = Object.freeze({ id: 'child', include: true })
    const children = Object.freeze([child])
    const root = Object.freeze({ id: 'root', children })

    expect(collectTreeWhere(root, () => true)).toEqual([root, child])
  })

  it('handles a tree wider than the argument-spread limit', () => {
    const children = Array.from({ length: 130_000 }, (_, index) => ({ index }))
    const wideSubtree = { index: -1, children }
    const tree = { index: -2, children: [wideSubtree] }

    const result = collectTreeWhere(tree, () => true)

    expect(result).toHaveLength(130_002)
    expect(result[0]).toBe(tree)
    expect(result[1]).toBe(wideSubtree)
    expect(result.at(-1)).toBe(children.at(-1))
  })
})
