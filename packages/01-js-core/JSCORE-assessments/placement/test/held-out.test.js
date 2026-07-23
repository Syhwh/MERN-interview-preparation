// Evaluator-owned held-out suite. Excluded from the default run; executes only via
// `pnpm test:held-out` (HELD_OUT=1). Harder variants of the SAME four threads —
// same describe names as visible.test.js so per-thread verdicts line up.
import { describe, expect, it } from 'vitest'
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

describe('value-vs-reference', () => {
  it('withScore under aliasing: a second reference to the input never sees the new score', () => {
    const shared = { name: 'Lin', score: 3 }
    const alias = shared // two names, one object
    const updated = withScore(shared, 50)
    expect(updated.score).toBe(50)
    expect(
      alias.score,
      'the alias saw the new score — the input object itself was mutated',
    ).toBe(3)
  })

  it('withScore returns a fresh object even when the new score equals the old one', () => {
    const player = { name: 'Lin', score: 5 }
    expect(withScore(player, 5), 'same score is not a licence to return the input').not.toBe(
      player,
    )
  })

  it('addTag: mutating the returned array must not leak back into the input', () => {
    const tags = ['x']
    const next = addTag(tags, 'y')
    next.push('z')
    expect(
      tags,
      'pushing onto the result changed the input — the two arrays share storage',
    ).toEqual(['x'])
  })
})

describe('array-methods', () => {
  const catalogue = () => [
    { name: 'cable', price: 10, stock: 30 },
    { name: 'hub', price: 40, stock: 0 },
    { name: 'stand', price: 10, stock: 5 },
    { name: 'dock', price: 40, stock: 1 },
    { name: 'strap', price: 10, stock: 0 },
  ]

  it('sortedByPrice is stable for equal prices and still leaves the input untouched', () => {
    const products = catalogue()
    const result = sortedByPrice(products)
    expect(
      result.map((p) => p.name),
      'equal-price products must keep their original relative order',
    ).toEqual(['cable', 'stand', 'strap', 'hub', 'dock'])
    expect(products.map((p) => p.name)).toEqual(['cable', 'hub', 'stand', 'dock', 'strap'])
  })

  it('sortedByPrice on an already-sorted catalogue still returns a new array, not the input', () => {
    const sorted = [
      { name: 'a', price: 1, stock: 1 },
      { name: 'b', price: 2, stock: 1 },
    ]
    const result = sortedByPrice(sorted)
    expect(result).toEqual(sorted)
    expect(result, 'already-sorted input is not a licence to return the input array').not.toBe(
      sorted,
    )
  })

  it('inStockNames follows input order, not stock magnitude', () => {
    expect(inStockNames(catalogue())).toEqual(['cable', 'stand', 'dock'])
  })

})

describe('closures', () => {
  it('counters created in a loop each keep their own count (no shared outer variable)', () => {
    const counters = []
    for (let i = 0; i < 3; i++) counters.push(makeCounter())
    counters[0].increment()
    counters[0].increment()
    counters[0].increment()
    counters[2].increment()
    expect(counters.map((c) => c.value())).toEqual([3, 0, 1])
  })

  it('interleaved increments across two counters never cross-contaminate', () => {
    const a = makeCounter(100)
    const b = makeCounter(-100)
    a.increment()
    b.increment()
    a.increment()
    expect(a.value()).toBe(102)
    expect(b.value()).toBe(-99)
  })

  it('an accumulator and a counter created back-to-back do not share hidden state', () => {
    const acc = makeAccumulator(10)
    const counter = makeCounter(10)
    acc(90)
    expect(counter.value(), 'the counter moved when the accumulator was fed').toBe(10)
    expect(acc(0)).toBe(100)
  })
})

describe('this-in-callbacks', () => {
  const makeAccount = () => ({
    owner: 'Ada',
    balance: 100,
    describe() {
      return `${this.owner}: ${this.balance}`
    },
    deposit(amount) {
      this.balance += amount
      return this.balance
    },
  })

  it('a bound method keeps its own receiver even when invoked with a foreign this via call()', () => {
    const account = bindAll(makeAccount(), ['describe'])
    const stolen = account.describe
    expect(
      stolen.call({ owner: 'Eve', balance: 0 }),
      'bind must be permanent — a later call() may not re-point this',
    ).toBe('Ada: 100')
  })

  it('bindAll binds every listed method, not just the first', () => {
    const account = bindAll(makeAccount(), ['describe', 'deposit'])
    const { describe: describeIt, deposit } = account
    expect(deposit(50)).toBe(150)
    expect(describeIt()).toBe('Ada: 150')
  })

  it('an extracted bound method works as an array callback', () => {
    const account = bindAll(makeAccount(), ['deposit'])
    ;[10, 20, 30].forEach(account.deposit)
    expect(account.balance).toBe(160)
  })
})
