/**
 * Method decorators (TC39 stage-3) — @logged, @measure, @memoize.
 * See README.md for the full contract.
 *
 * The `Calculator` class is given; your job is the three decorators.
 */

export interface CallRecord {
  method: string
  args: readonly unknown[]
}

export interface MeasureRecord {
  method: string
  ms: number
}

/** Shared instrumentation sink the decorators write into. */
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

/** Records every call (method name + args) into `instrumentation.calls`. */
export function logged<This, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  void target
  void context
  return function (this: This, ..._args: Args): Return {
    throw new Error('Not implemented')
  }
}

/** Records a duration record into `instrumentation.measures` around each call. */
export function measure<This, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  void target
  void context
  return function (this: This, ..._args: Args): Return {
    throw new Error('Not implemented')
  }
}

/** Caches the result keyed by the first argument, per instance. */
export function memoize<This extends object, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  void target
  void context
  return function (this: This, ..._args: Args): Return {
    throw new Error('Not implemented')
  }
}

export class Calculator {
  /** Counts real (non-memoized) `square` computations, for observing caching. */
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
