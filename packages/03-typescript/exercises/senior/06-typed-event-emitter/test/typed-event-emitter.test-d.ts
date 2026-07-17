import { describe, expectTypeOf, it } from 'vitest'
import { TypedEmitter } from '#ex/senior/06-typed-event-emitter'

type User = { id: string; name: string }

type Events = {
  login: [user: User, at: Date]
  logout: []
  message: [text: string]
}

describe('TypedEmitter — type-level contract', () => {
  const emitter = new TypedEmitter<Events>()
  const user: User = { id: 'u1', name: 'Ada' }

  it('infers listener parameter types from the event map', () => {
    emitter.on('login', (u, at) => {
      expectTypeOf(u).toEqualTypeOf<User>()
      expectTypeOf(at).toEqualTypeOf<Date>()
    })
    emitter.once('message', (text) => {
      expectTypeOf(text).toEqualTypeOf<string>()
    })
  })

  it('emit demands the exact payload tuple', () => {
    expectTypeOf(emitter.emit('login', user, new Date())).toEqualTypeOf<boolean>()

    // @ts-expect-error — missing the `at: Date` argument
    emitter.emit('login', user)

    // @ts-expect-error — second argument must be a Date
    emitter.emit('login', user, 'not-a-date')

    // @ts-expect-error — logout carries no payload
    emitter.emit('logout', user)

    // @ts-expect-error — unknown event name
    emitter.emit('signup')
  })

  it('listeners cannot declare parameters the event does not provide', () => {
    // @ts-expect-error — logout listeners receive no arguments
    emitter.on('logout', (who: User) => {
      void who
    })
  })

  it('empty-tuple events need no arguments', () => {
    emitter.emit('logout')
    emitter.on('logout', () => {})
  })

  it('on/once return an unsubscribe thunk; off returns void', () => {
    expectTypeOf(emitter.on('logout', () => {})).toEqualTypeOf<() => void>()
    expectTypeOf(emitter.once('logout', () => {})).toEqualTypeOf<() => void>()
    expectTypeOf(emitter.off('logout', () => {})).toEqualTypeOf<void>()
    expectTypeOf(emitter.listenerCount('message')).toEqualTypeOf<number>()
  })

  it('waitFor resolves with the event args tuple', () => {
    expectTypeOf(emitter.waitFor('login')).toEqualTypeOf<
      Promise<[user: User, at: Date]>
    >()
    expectTypeOf(emitter.waitFor('logout')).toEqualTypeOf<Promise<[]>>()
  })

  it('waitFor filter parameters are typed by the event map', () => {
    void emitter.waitFor('message', {
      timeoutMs: 100,
      filter: (text) => {
        expectTypeOf(text).toEqualTypeOf<string>()
        return text.length > 0
      },
    })

    // @ts-expect-error — filter params must match the event's tuple
    void emitter.waitFor('message', { filter: (n: number) => n > 0 })
  })
})
