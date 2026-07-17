/**
 * Method decorators (TC39 stage-3) — @logged, @measure, @memoize.
 * See README.md for the full contract.
 */

export interface CallRecord {
  method: string
  args: readonly unknown[]
}

export interface MeasureRecord {
  method: string
  ms: number
}

export const instrumentation: {
  calls: CallRecord[]
  measures: MeasureRecord[]
  reset(): void
} = {
  calls: [],
  measures: [],
  reset() {
    this.calls = []
    this.measures = []
  },
}

export function logged<This, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  const method = String(context.name)
  return function (this: This, ...args: Args): Return {
    instrumentation.calls.push({ method, args })
    return target.call(this, ...args)
  }
}

export function measure<This, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  const method = String(context.name)
  return function (this: This, ...args: Args): Return {
    const start = performance.now()
    const result = target.call(this, ...args)
    instrumentation.measures.push({ method, ms: performance.now() - start })
    return result
  }
}

export function memoize<This extends object, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  void context
  // One cache per instance: a WeakMap keyed by `this` avoids leaking memory and
  // keeps instances independent.
  const caches = new WeakMap<This, Map<unknown, Return>>()
  return function (this: This, ...args: Args): Return {
    let cache = caches.get(this)
    if (cache === undefined) {
      cache = new Map<unknown, Return>()
      caches.set(this, cache)
    }
    const key = args[0]
    if (cache.has(key)) return cache.get(key) as Return
    const result = target.call(this, ...args)
    cache.set(key, result)
    return result
  }
}

export class Calculator {
  squareComputations = 0

  @logged
  add(a: number, b: number): number {
    return a + b
  }

  @measure
  multiply(a: number, b: number): number {
    return a * b
  }

  @memoize
  square(n: number): number {
    this.squareComputations++
    return n * n
  }
}
