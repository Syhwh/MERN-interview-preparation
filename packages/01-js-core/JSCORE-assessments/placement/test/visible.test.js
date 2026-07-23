import { describe, expect, it } from 'vitest'
import { deepFreeze } from '#test-helpers'
import {
  addTag,
  bindAll,
  inStockNames,
  makeAccumulator,
  makeCounter,
  sortedByPrice,
  totalStockValue,
  withScore,
} from '../src/index.js'

const catalogue = () => [
  { name: 'keyboard', price: 60, stock: 4 },
  { name: 'monitor', price: 250, stock: 0 },
  { name: 'mouse', price: 25, stock: 12 },
  { name: 'webcam', price: 60, stock: 2 },
]

describe('value-vs-reference', () => {
  it('withScore returns a copy carrying the new score and every other field intact', () => {
    const player = { name: 'Ada', score: 10, team: 'blue' }
    const updated = withScore(player, 42)
    expect(updated).toEqual({ name: 'Ada', score: 42, team: 'blue' })
    expect(updated, 'withScore must return a NEW object, not the input').not.toBe(player)
  })

  it('withScore leaves the input object untouched (assignment to a frozen input throws)', () => {
    const player = deepFreeze({ name: 'Grace', score: 7 })
    const updated = withScore(player, 99)
    expect(updated.score).toBe(99)
    expect(player.score, 'the original object must still hold its old score').toBe(7)
  })

  it('addTag returns a new array with the tag appended at the end', () => {
    const tags = ['js', 'core']
    const next = addTag(tags, 'arrays')
    expect(next).toEqual(['js', 'core', 'arrays'])
    expect(next, 'addTag must return a NEW array, not the input').not.toBe(tags)
  })

  it('addTag never mutates the input — original length and contents survive the call', () => {
    const tags = deepFreeze(['a', 'b'])
    expect(addTag(tags, 'c')).toEqual(['a', 'b', 'c'])
    expect(tags, 'the input array must be exactly as the caller left it').toEqual(['a', 'b'])
  })
})

describe('array-methods', () => {
  it('inStockNames keeps only in-stock products, preserving input order', () => {
    expect(inStockNames(catalogue())).toEqual(['keyboard', 'mouse', 'webcam'])
  })

  it('inStockNames returns [] for an empty catalogue', () => {
    expect(inStockNames([])).toEqual([])
  })

  it('sortedByPrice returns a new array ordered by ascending price', () => {
    const result = sortedByPrice(catalogue())
    expect(result.map((p) => p.price)).toEqual([25, 60, 60, 250])
    expect(result.map((p) => p.name)).toEqual(['mouse', 'keyboard', 'webcam', 'monitor'])
  })

  it('sortedByPrice leaves the input array in its original order (no in-place sort)', () => {
    const products = catalogue()
    sortedByPrice(products)
    expect(
      products.map((p) => p.name),
      'the input was reordered — Array.prototype.sort mutates in place; sort a copy instead',
    ).toEqual(['keyboard', 'monitor', 'mouse', 'webcam'])
  })

  it('totalStockValue sums price × stock across the catalogue, and an empty catalogue is 0', () => {
    expect(totalStockValue(catalogue())).toBe(60 * 4 + 250 * 0 + 25 * 12 + 60 * 2)
    expect(totalStockValue([])).toBe(0)
  })
})

describe('closures', () => {
  it('makeCounter counts up from its start value across successive calls', () => {
    const counter = makeCounter(10)
    expect(counter.increment()).toBe(11)
    expect(counter.increment()).toBe(12)
    expect(counter.value()).toBe(12)
    expect(counter.value(), 'value() must not change the count').toBe(12)
  })

  it('two counters from makeCounter advance independently', () => {
    const a = makeCounter()
    const b = makeCounter()
    a.increment()
    a.increment()
    expect(a.value()).toBe(2)
    expect(b.value(), 'incrementing counter A must never move counter B').toBe(0)
  })

  it('makeAccumulator keeps a running total across calls', () => {
    const acc = makeAccumulator(100)
    expect(acc(1)).toBe(101)
    expect(acc(9)).toBe(110)
    expect(acc(-10)).toBe(100)
  })

  it('accumulators from separate makeAccumulator calls do not share their total', () => {
    const a = makeAccumulator()
    const b = makeAccumulator()
    a(5)
    expect(a(5)).toBe(10)
    expect(b(1), 'feeding accumulator A must never change accumulator B').toBe(1)
  })
})

describe('this-in-callbacks', () => {
  const makeGreeter = () => ({
    name: 'Ada',
    greet() {
      return `Hello, ${this.name}`
    },
    shout() {
      return `${this.name}!`
    },
  })

  it('a method extracted after bindAll still reads its own object state', () => {
    const greeter = bindAll(makeGreeter(), ['greet'])
    const extracted = greeter.greet
    expect(
      extracted(),
      'an extracted method loses `this` unless it was bound to its object',
    ).toBe('Hello, Ada')
  })

  it('a bound method survives being passed as a callback to another function', () => {
    const greeter = bindAll(makeGreeter(), ['greet'])
    const callWithNoReceiver = (cb) => cb()
    expect(callWithNoReceiver(greeter.greet)).toBe('Hello, Ada')
  })

  it('bindAll returns the same object it was given', () => {
    const greeter = makeGreeter()
    expect(bindAll(greeter, ['greet', 'shout'])).toBe(greeter)
  })

  it('bindAll throws a TypeError when a listed name is not a method of the object', () => {
    expect(() => bindAll(makeGreeter(), ['greet', 'missing'])).toThrowError(TypeError)
  })
})
