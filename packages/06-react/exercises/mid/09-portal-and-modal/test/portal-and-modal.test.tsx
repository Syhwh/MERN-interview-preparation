import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Modal } from '../src/index.js'

afterEach(cleanup)

/** A trigger button that opens a modal — mirrors real usage for focus tests. */
function Harness({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Modal open={open} onClose={() => setOpen(false)}>
        <p>Dialog body</p>
        <button>Inside</button>
      </Modal>
    </>
  )
}

describe('normal cases', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <Modal open={false} onClose={() => {}}>
        <p>Hidden</p>
      </Modal>,
    )
    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument()
  })

  it('portals the dialog into document.body', () => {
    const { container } = render(
      <Modal open onClose={() => {}}>
        <p>Body content</p>
      </Modal>,
    )
    const backdrop = screen.getByTestId('backdrop')
    // The portal mounts the backdrop directly under document.body, not inside
    // the component's own container.
    expect(backdrop.parentElement).toBe(document.body)
    expect(container).not.toContainElement(screen.getByRole('dialog'))
  })

  it('sets role="dialog" and aria-modal', () => {
    render(
      <Modal open onClose={() => {}}>
        <p>Content</p>
      </Modal>,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it('moves focus into the dialog on open and restores it on close', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Open' })
    await user.click(trigger)

    expect(screen.getByRole('dialog')).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(trigger).toHaveFocus()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('edge cases', () => {
  it('closes on Escape', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <Modal open onClose={onClose}>
        <p>Content</p>
      </Modal>,
    )

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on backdrop click', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <Modal open onClose={onClose}>
        <p>Content</p>
      </Modal>,
    )

    await user.click(screen.getByTestId('backdrop'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does NOT close on a click inside the content', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <Modal open onClose={onClose}>
        <button>Inside</button>
      </Modal>,
    )

    await user.click(screen.getByRole('button', { name: 'Inside' }))
    await user.click(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('does not listen for Escape while closed', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <Modal open={false} onClose={onClose}>
        <p>Content</p>
      </Modal>,
    )

    await user.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('unmounts the portal content when closed after being open', () => {
    const { rerender } = render(
      <Modal open onClose={() => {}}>
        <p>Content</p>
      </Modal>,
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    rerender(
      <Modal open={false} onClose={() => {}}>
        <p>Content</p>
      </Modal>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByTestId('backdrop')).not.toBeInTheDocument()
  })
})
