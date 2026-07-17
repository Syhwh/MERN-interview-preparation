import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Suspense } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createResource,
  UserPage,
  UserProfile,
  type User,
} from '../src/index.js'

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
    // Expected React noise: the boundary re-throwing the caught error, and the
    // "%o" object-format lines React uses to print it. Filter, don't fail on it.
    if (
      message.includes('boom') ||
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

describe('normal cases', () => {
  it('createResource returns a stable promise until invalidate', () => {
    const loader = vi.fn(async (): Promise<User> => ({ id: '1', name: 'Ada' }))
    const resource = createResource(loader)

    const first = resource.read()
    const second = resource.read()
    expect(first).toBe(second)
    expect(loader).toHaveBeenCalledTimes(1)

    resource.invalidate()
    const third = resource.read()
    expect(third).not.toBe(first)
    expect(loader).toHaveBeenCalledTimes(2)
  })

  it('shows the loading fallback while pending, then the content', async () => {
    const d = deferred<User>()
    const resource = createResource(() => d.promise)
    await renderSuspending(<UserPage resource={resource} />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading…')

    await act(async () => {
      d.resolve({ id: '1', name: 'Ada Lovelace' })
    })

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('two components sharing a resource cause exactly one loader call', async () => {
    const d = deferred<User>()
    const loader = vi.fn(() => d.promise)
    const resource = createResource(loader)

    await renderSuspending(
      <Suspense fallback={<div role="status">Loading…</div>}>
        <UserProfile resource={resource} />
        <UserProfile resource={resource} />
      </Suspense>,
    )

    await act(async () => {
      d.resolve({ id: '1', name: 'Ada' })
    })

    expect(screen.getAllByText('Ada')).toHaveLength(2)
    expect(loader).toHaveBeenCalledTimes(1)
  })
})

describe('edge cases', () => {
  it('renders the error boundary fallback on rejection', async () => {
    const d = deferred<User>()
    const resource = createResource(() => d.promise)
    await renderSuspending(<UserPage resource={resource} />)

    await act(async () => {
      d.reject(new Error('boom'))
      await d.promise.catch(() => {})
    })

    expect(screen.getByRole('alert')).toHaveTextContent('boom')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('recovers to content when retry is clicked with a now-succeeding loader', async () => {
    const deferreds = [deferred<User>(), deferred<User>()]
    let call = 0
    const loader = vi.fn(() => deferreds[call++]!.promise)
    const resource = createResource(loader)
    const user = userEvent.setup()
    await renderSuspending(<UserPage resource={resource} />)

    await act(async () => {
      deferreds[0]!.reject(new Error('boom'))
      await deferreds[0]!.promise.catch(() => {})
    })
    expect(screen.getByRole('alert')).toHaveTextContent('boom')

    // Retry invalidates + resets → a fresh loader call (the second deferred).
    // Wrap in an awaited act so the re-suspension commits cleanly.
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Retry' }))
    })
    expect(loader).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('status')).toBeInTheDocument()

    await act(async () => {
      deferreds[1]!.resolve({ id: '1', name: 'Grace Hopper' })
    })
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('invalidate() causes the next read to call the loader again', async () => {
    const deferreds = [deferred<User>(), deferred<User>()]
    let call = 0
    const loader = vi.fn(() => deferreds[call++]!.promise)
    const resource = createResource(loader)

    resource.read()
    resource.read()
    expect(loader).toHaveBeenCalledTimes(1)

    resource.invalidate()
    resource.read()
    expect(loader).toHaveBeenCalledTimes(2)
  })
})
