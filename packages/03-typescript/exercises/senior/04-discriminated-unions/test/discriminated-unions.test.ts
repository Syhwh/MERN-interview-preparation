import { describe, expect, it } from 'vitest'
import {
  assertNever,
  fold,
  isSettled,
  reducer,
  type RemoteData,
  type RemoteEvent,
} from '#ex/senior/04-discriminated-unions'

type State = RemoteData<{ name: string }, string>

const idle: State = { status: 'idle' }
const loading: State = { status: 'loading', startedAt: 1000 }
const success: State = { status: 'success', data: { name: 'ada' }, fetchedAt: 1200 }
const failure: State = { status: 'failure', error: 'boom', retries: 2 }

const FETCH: RemoteEvent<{ name: string }, string> = { type: 'FETCH', startedAt: 5000 }
const RESOLVE: RemoteEvent<{ name: string }, string> = {
  type: 'RESOLVE',
  data: { name: 'grace' },
  fetchedAt: 5200,
}
const REJECT: RemoteEvent<{ name: string }, string> = { type: 'REJECT', error: 'nope' }
const RESET: RemoteEvent<{ name: string }, string> = { type: 'RESET' }

describe('reducer — transition table', () => {
  it('idle: FETCH → loading; RESET → idle; RESOLVE/REJECT ignored', () => {
    expect(reducer(idle, FETCH)).toEqual({ status: 'loading', startedAt: 5000 })
    expect(reducer(idle, RESET)).toEqual({ status: 'idle' })
    expect(reducer(idle, RESOLVE)).toBe(idle)
    expect(reducer(idle, REJECT)).toBe(idle)
  })

  it('loading: RESOLVE → success; REJECT → failure(retries 0); FETCH ignored; RESET → idle', () => {
    expect(reducer(loading, RESOLVE)).toEqual({
      status: 'success',
      data: { name: 'grace' },
      fetchedAt: 5200,
    })
    expect(reducer(loading, REJECT)).toEqual({
      status: 'failure',
      error: 'nope',
      retries: 0,
    })
    expect(reducer(loading, FETCH)).toBe(loading)
    expect(reducer(loading, RESET)).toEqual({ status: 'idle' })
  })

  it('success: FETCH → loading; RESOLVE replaces data; REJECT ignored; RESET → idle', () => {
    expect(reducer(success, FETCH)).toEqual({ status: 'loading', startedAt: 5000 })
    expect(reducer(success, RESOLVE)).toEqual({
      status: 'success',
      data: { name: 'grace' },
      fetchedAt: 5200,
    })
    expect(reducer(success, REJECT)).toBe(success)
    expect(reducer(success, RESET)).toEqual({ status: 'idle' })
  })

  it('failure: FETCH → loading; REJECT increments retries; RESOLVE ignored; RESET → idle', () => {
    expect(reducer(failure, FETCH)).toEqual({ status: 'loading', startedAt: 5000 })
    expect(reducer(failure, REJECT)).toEqual({
      status: 'failure',
      error: 'nope',
      retries: 3,
    })
    expect(reducer(failure, RESOLVE)).toBe(failure)
    expect(reducer(failure, RESET)).toEqual({ status: 'idle' })
  })

  it('ignored transitions return the exact same reference (no clone)', () => {
    expect(reducer(idle, RESOLVE)).toBe(idle)
    expect(reducer(loading, FETCH)).toBe(loading)
    expect(reducer(success, REJECT)).toBe(success)
    expect(reducer(failure, RESOLVE)).toBe(failure)
  })
})

describe('reducer — edge cases', () => {
  it('throws via assertNever when an unknown event object reaches the default', () => {
    const bogus = { type: 'BOGUS' } as unknown as RemoteEvent<{ name: string }, string>
    expect(() => reducer(idle, bogus)).toThrow(/Unexpected value/)
  })

  it('assertNever always throws when called directly', () => {
    expect(() => assertNever('x' as never)).toThrow(/Unexpected value/)
  })
})

describe('fold', () => {
  const label = (state: State): string =>
    fold(state, {
      idle: () => 'idle',
      loading: (s) => `loading@${s.startedAt}`,
      success: (s) => `data:${s.data.name}`,
      failure: (s) => `error:${s.error}#${s.retries}`,
    })

  it('routes each state to its matching handler with narrowed payloads', () => {
    expect(label(idle)).toBe('idle')
    expect(label(loading)).toBe('loading@1000')
    expect(label(success)).toBe('data:ada')
    expect(label(failure)).toBe('error:boom#2')
  })
})

describe('isSettled', () => {
  it('is true only for success and failure', () => {
    expect(isSettled(idle)).toBe(false)
    expect(isSettled(loading)).toBe(false)
    expect(isSettled(success)).toBe(true)
    expect(isSettled(failure)).toBe(true)
  })

  it('narrows the state so settled fields are reachable', () => {
    const state: State = success
    if (isSettled(state)) {
      // success branch is reachable; assert on the narrowed shape.
      expect('data' in state || 'error' in state).toBe(true)
    } else {
      throw new Error('expected settled')
    }
  })
})
