import { describe, expectTypeOf, it } from 'vitest'
import { flow, pipe, pipeAsync, type MyAwaited } from '#ex/senior/08-typed-compose'

describe('pipe — inference', () => {
  it('infers the final return type through the chain', () => {
    const out = pipe(
      '  hi  ',
      (s) => s.trim(),
      (s) => s.length,
      (n) => n > 0,
    )
    expectTypeOf(out).toEqualTypeOf<boolean>()
  })

  it('pipe with no functions returns the value type', () => {
    expectTypeOf(pipe(42)).toEqualTypeOf<number>()
    expectTypeOf(pipe('x')).toEqualTypeOf<string>()
  })

  it('infers intermediate parameter types (no explicit annotations)', () => {
    pipe(
      [1, 2, 3],
      (nums) => {
        expectTypeOf(nums).toEqualTypeOf<number[]>()
        return nums.join(',')
      },
      (s) => {
        expectTypeOf(s).toEqualTypeOf<string>()
        return s
      },
    )
  })

  it('rejects a type mismatch between the value and the first function', () => {
    // Single-line call so the mismatch error and the directive stay adjacent.
    // @ts-expect-error — the function must accept the value's type (string), not number
    pipe('text', (n: number) => n + 1)
  })

  it('rejects a mid-chain mismatch between adjacent functions', () => {
    // @ts-expect-error — the second function receives number (the first's return), not boolean
    pipe('text', (s) => s.length, (b: boolean) => !b)
  })
})

describe('flow — inference', () => {
  it('returns a function typed by the first params and last return', () => {
    const f = flow(
      (s: string) => s.split(','),
      (parts) => parts.length,
    )
    expectTypeOf(f).toEqualTypeOf<(s: string) => number>()
  })

  it('preserves multiple leading parameters', () => {
    const f = flow(
      (a: number, b: number) => a + b,
      (n) => `${n}`,
    )
    expectTypeOf(f).parameters.toEqualTypeOf<[number, number]>()
    expectTypeOf(f).returns.toEqualTypeOf<string>()
  })

  it('rejects a mid-chain mismatch', () => {
    // Single-line call keeps the mismatch error on the same line as the directive.
    // @ts-expect-error — string return cannot feed the next function's boolean parameter
    flow((n: number) => String(n), (b: boolean) => !b)
  })
})

describe('MyAwaited', () => {
  it('unwraps a single promise', () => {
    expectTypeOf<MyAwaited<Promise<string>>>().toEqualTypeOf<string>()
    expectTypeOf<MyAwaited<Promise<{ field: number }>>>().toEqualTypeOf<{
      field: number
    }>()
  })

  it('unwraps nested promises to the innermost value', () => {
    expectTypeOf<MyAwaited<Promise<Promise<string | number>>>>().toEqualTypeOf<
      string | number
    >()
    expectTypeOf<
      MyAwaited<Promise<Promise<Promise<string | boolean>>>>
    >().toEqualTypeOf<string | boolean>()
  })

  it('passes non-thenables through unchanged', () => {
    expectTypeOf<MyAwaited<number>>().toEqualTypeOf<number>()
    expectTypeOf<MyAwaited<boolean>>().toEqualTypeOf<boolean>()
    expectTypeOf<MyAwaited<null>>().toEqualTypeOf<null>()
    expectTypeOf<MyAwaited<undefined>>().toEqualTypeOf<undefined>()
    // A promise OF a function unwraps to the function, not its return type.
    expectTypeOf<MyAwaited<Promise<() => 'foo'>>>().toEqualTypeOf<() => 'foo'>()
  })

  it('unwraps custom thenables, including unusual then signatures', () => {
    type Custom = { then(onfulfilled: (value: number) => void): void }
    expectTypeOf<MyAwaited<Custom>>().toEqualTypeOf<number>()

    type Nested = { then(cb: (value: Promise<string>) => unknown): unknown }
    expectTypeOf<MyAwaited<Nested>>().toEqualTypeOf<string>()
  })
})

describe('pipeAsync — inference', () => {
  it('resolves to MyAwaited of the last step, always wrapped in Promise', () => {
    const out = pipeAsync(
      2,
      (n) => n + 1,
      async (n) => `${n}`,
      (s) => s.length,
    )
    expectTypeOf(out).toEqualTypeOf<Promise<number>>()
  })

  it('a plain-value last step is still a Promise', () => {
    expectTypeOf(pipeAsync(1, (n) => n + 1)).toEqualTypeOf<Promise<number>>()
  })

  it('feeds each step the awaited output of the previous one', () => {
    pipeAsync(
      1,
      async (n) => {
        expectTypeOf(n).toEqualTypeOf<number>()
        return `${n}`
      },
      (s) => {
        // Received the awaited string, not Promise<string>.
        expectTypeOf(s).toEqualTypeOf<string>()
        return s.length
      },
    )
  })

  it('rejects a mid-chain mismatch on the awaited type', () => {
    pipeAsync(
      1,
      async (n) => `${n}`,
      // @ts-expect-error — receives string (awaited), not number
      (n: number) => n + 1,
    )
  })
})
