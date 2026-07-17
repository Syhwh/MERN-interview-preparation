import { describe, expectTypeOf, it } from 'vitest'
import {
  assertNever,
  fold,
  isSettled,
  reducer,
  type FailureState,
  type RemoteData,
  type SuccessState,
} from '#ex/senior/04-discriminated-unions'

type State = RemoteData<{ name: string }, string>

// Declared as the full union (not narrowed). A `const state = { status: 'idle' }`
// would narrow to IdleState, collapsing the generic inference of T/E to `unknown`
// — these tests assert precisely that T/E survive, so the union type is required.
declare const state: State

describe('reducer — type level', () => {
  it('returns RemoteData<T, E>', () => {
    expectTypeOf(reducer(state, { type: 'FETCH', startedAt: 1 })).toEqualTypeOf<State>()
  })

  it('rejects events that are not part of the union', () => {
    // @ts-expect-error — 'BOGUS' is not a valid event type
    reducer(state, { type: 'BOGUS' })
    // @ts-expect-error — RESOLVE requires data + fetchedAt
    reducer(state, { type: 'RESOLVE' })
  })
})

describe('fold — type level', () => {
  it('narrows each handler payload to its member', () => {
    fold(state, {
      idle: () => 0,
      loading: (s) => {
        expectTypeOf(s).toEqualTypeOf<{ status: 'loading'; startedAt: number }>()
        return 0
      },
      success: (s) => {
        expectTypeOf(s.data).toEqualTypeOf<{ name: string }>()
        return 0
      },
      failure: (s) => {
        expectTypeOf(s.error).toEqualTypeOf<string>()
        expectTypeOf(s.retries).toEqualTypeOf<number>()
        return 0
      },
    })
  })

  it('infers the return type from the handlers', () => {
    const out = fold(state, {
      idle: () => 'a' as const,
      loading: () => 'b' as const,
      success: () => 'c' as const,
      failure: () => 'd' as const,
    })
    expectTypeOf(out).toEqualTypeOf<'a' | 'b' | 'c' | 'd'>()
  })

  it('rejects a handlers object that is missing a case', () => {
    // @ts-expect-error — `failure` handler is missing
    fold(state, {
      idle: () => 0,
      loading: () => 0,
      success: () => 0,
    })
  })
})

describe('isSettled — type level', () => {
  it('narrows to the settled union inside the guard', () => {
    if (isSettled(state)) {
      expectTypeOf(state).toEqualTypeOf<SuccessState<{ name: string }> | FailureState<string>>()
      expectTypeOf(state.status).toEqualTypeOf<'success' | 'failure'>()
    } else {
      expectTypeOf(state.status).toEqualTypeOf<'idle' | 'loading'>()
    }
  })
})

describe('assertNever — type level', () => {
  it('accepts an exhausted union (never) and rejects a live one', () => {
    switch (state.status) {
      case 'idle':
      case 'loading':
      case 'success':
      case 'failure':
        break
      default:
        assertNever(state) // compiles only because the switch is exhaustive
    }

    const notNever = 'still-a-string'
    // @ts-expect-error — a non-never value cannot be passed to assertNever
    assertNever(notNever)
  })
})
