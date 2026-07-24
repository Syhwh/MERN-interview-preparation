import { act, cleanup, render, screen } from '@testing-library/react'
import { Suspense } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeResource, UserCard, UserSection, type User } from '../src/index.js'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/**
 * A suspending component's initial render must be flushed inside an awaited
 * `act`, or React warns and never commits the resolved tree.
 */
async function renderSuspending(ui: ReactElement) {
  await act(async () => {
    render(ui)
  })
}

/**
 * React writes caught boundary errors to console.error (twice, in dev). Filter
 * that expected noise while still surfacing anything unexpected.
 */
let errorSpy: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error').mockImplementation((...args) => {
    const message = args.map((a) => String(a)).join(' ')
    if (
      message.includes('user 404 not found') ||
      message.includes('%o') ||
      message.includes('The above error occurred') ||
      message.includes('React will try to recreate')
    ) {
      return
    }
    throw new Error(`Unexpected console.error: ${message}`)
  })
})
afterEach(() => {
  errorSpy.mockRestore()
  cleanup()
})

describe('makeResource — the read() protocol', () => {
  it('read() while pending throws a thenable (the suspend signal), not an Error', () => {
    const d = deferred<string>()
    const resource = makeResource(d.promise)

    let thrown: unknown
    try {
      resource.read()
    } catch (x) {
      thrown = x
    }
    expect(thrown).toBeDefined()
    expect(thrown).not.toBeInstanceOf(Error)
    expect(typeof (thrown as PromiseLike<unknown>).then).toBe('function')
  })

  it('read() after the promise fulfills returns the value synchronously', async () => {
    const d = deferred<string>()
    const resource = makeResource(d.promise)

    d.resolve('payload')
    await d.promise

    expect(resource.read()).toBe('payload')
    expect(resource.read()).toBe('payload') // repeatable — no re-subscription
  })

  it('read() after the promise rejects throws the rejection reason itself', async () => {
    const d = deferred<string>()
    const boom = new Error('user 404 not found')
    const resource = makeResource(d.promise)

    d.reject(boom)
    await d.promise.catch(() => {})

    expect(() => resource.read()).toThrow(boom)
  })
})

describe('normal cases', () => {
  it('UserCard suspends into the nearest fallback, then renders the name on resolve', async () => {
    const d = deferred<User>()
    const resource = makeResource(d.promise)

    await renderSuspending(
      <Suspense fallback={<div role="status">Loading…</div>}>
        <UserCard resource={resource} />
      </Suspense>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()

    await act(async () => {
      d.resolve({ id: '1', name: 'Ada Lovelace' })
    })

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('UserSection shows its own Loading… fallback while pending, then the data', async () => {
    const d = deferred<User>()
    const resource = makeResource(d.promise)

    await renderSuspending(<UserSection resource={resource} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')

    await act(async () => {
      d.resolve({ id: '2', name: 'Grace Hopper' })
    })

    expect(await screen.findByText('Grace Hopper')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

describe('edge cases', () => {
  it('rejection surfaces in the error boundary fallback with the error message', async () => {
    const d = deferred<User>()
    const resource = makeResource(d.promise)

    await renderSuspending(<UserSection resource={resource} />)
    expect(screen.getByRole('status')).toBeInTheDocument()

    await act(async () => {
      d.reject(new Error('user 404 not found'))
      await d.promise.catch(() => {})
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'user 404 not found',
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('a settled resource caches: second mount renders synchronously with no refetch', async () => {
    const factory = vi.fn(
      async (): Promise<User> => ({ id: '3', name: 'Margaret Hamilton' }),
    )
    const promise = factory()
    const resource = makeResource(promise)

    await renderSuspending(<UserSection resource={resource} />)
    await act(async () => {
      await promise
    })
    expect(screen.getByText('Margaret Hamilton')).toBeInTheDocument()

    cleanup() // unmount everything

    // Second mount: the resource already holds the value, so the tree commits
    // in the same synchronous render — no fallback flash, no new fetch.
    render(<UserSection resource={resource} />)
    expect(screen.getByText('Margaret Hamilton')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(factory).toHaveBeenCalledTimes(1)
  })
})
