import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Tabs } from '../src/index.js'

afterEach(cleanup)

function BasicTabs({
  onValueChange = () => {},
  defaultValue = 'a',
}: {
  onValueChange?: (v: string) => void
  defaultValue?: string
}) {
  return (
    <Tabs defaultValue={defaultValue} onValueChange={onValueChange}>
      <Tabs.List>
        <Tabs.Tab value="a">First</Tabs.Tab>
        {/* Intermediate wrapper — composition must stay agnostic. */}
        <div>
          <Tabs.Tab value="b">Second</Tabs.Tab>
        </div>
        <Tabs.Tab value="c" disabled>
          Third
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panels>
        <Tabs.Panel value="a">Panel A</Tabs.Panel>
        <Tabs.Panel value="b">Panel B</Tabs.Panel>
        <Tabs.Panel value="c">Panel C</Tabs.Panel>
      </Tabs.Panels>
    </Tabs>
  )
}

describe('normal cases', () => {
  it('renders the correct ARIA roles', () => {
    render(<BasicTabs />)
    expect(screen.getByRole('tablist')).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    // Only the active panel is visible; getByRole excludes hidden ones.
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel A')
  })

  it('selects the default tab and shows its panel', () => {
    render(<BasicTabs defaultValue="b" />)
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute(
      'aria-selected',
      'false',
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B')
  })

  it('wires aria-controls / aria-labelledby / id between tab and panel', () => {
    render(<BasicTabs />)
    const tab = screen.getByRole('tab', { name: 'First' })
    const panel = screen.getByRole('tabpanel')
    expect(tab).toHaveAttribute('aria-controls', panel.id)
    expect(panel).toHaveAttribute('aria-labelledby', tab.id)
    expect(tab.id).toBeTruthy()
    expect(panel.id).toBeTruthy()
  })

  it('applies roving tabindex (selected 0, others -1)', () => {
    render(<BasicTabs />)
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute(
      'tabindex',
      '0',
    )
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute(
      'tabindex',
      '-1',
    )
  })

  it('changes selection on click (uncontrolled) and fires onValueChange', async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    render(<BasicTabs onValueChange={onValueChange} />)

    await user.click(screen.getByRole('tab', { name: 'Second' }))

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b')
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B')
  })

  // Activation mode is a learner decision (see DECISION.md): ArrowRight may either
  // activate on focus (automatic) or only move focus, activating on Enter/Space (manual).
  // Both are valid WAI-ARIA tab patterns; this test accepts either branch.
  it('moves focus to the next tab with ArrowRight (automatic or manual activation)', async () => {
    const user = userEvent.setup()
    render(<BasicTabs />)

    await user.click(screen.getByRole('tab', { name: 'First' }))
    await user.keyboard('{ArrowRight}')

    const second = screen.getByRole('tab', { name: 'Second' })
    expect(second).toHaveFocus()

    if (second.getAttribute('aria-selected') === 'true') {
      // Automatic activation: focus also selects and reveals the panel.
      expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B')
    } else {
      // Manual activation: focus moved but selection stays until Enter/Space.
      expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel A')
      await user.keyboard('{Enter}')
      expect(second).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B')
    }
  })
})

describe('edge cases', () => {
  it('throws a descriptive error when Tab is used outside Tabs', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Tabs.Tab value="x">Orphan</Tabs.Tab>)).toThrow(
      /must be rendered inside a <Tabs>/,
    )
    spy.mockRestore()
  })

  it('controlled mode: clicks call onValueChange but do not change selection until value updates', async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Tabs value="a" onValueChange={onValueChange}>
        <Tabs.List>
          <Tabs.Tab value="a">First</Tabs.Tab>
          <Tabs.Tab value="b">Second</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel value="a">Panel A</Tabs.Panel>
          <Tabs.Panel value="b">Panel B</Tabs.Panel>
        </Tabs.Panels>
      </Tabs>,
    )

    await user.click(screen.getByRole('tab', { name: 'Second' }))

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b')
    // Parent did not update `value`, so selection is unchanged.
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel A')
  })

  it('controlled mode: external state change drives selection', async () => {
    function Controlled() {
      const [value, setValue] = useState('a')
      return (
        <>
          <button onClick={() => setValue('b')}>go b</button>
          <Tabs value={value} onValueChange={setValue}>
            <Tabs.List>
              <Tabs.Tab value="a">First</Tabs.Tab>
              <Tabs.Tab value="b">Second</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panels>
              <Tabs.Panel value="a">Panel A</Tabs.Panel>
              <Tabs.Panel value="b">Panel B</Tabs.Panel>
            </Tabs.Panels>
          </Tabs>
        </>
      )
    }
    const user = userEvent.setup()
    render(<Controlled />)

    await user.click(screen.getByRole('button', { name: 'go b' }))
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B')
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('ArrowRight wraps from the last enabled tab to the first', async () => {
    const user = userEvent.setup()
    render(<BasicTabs defaultValue="b" />)

    await user.click(screen.getByRole('tab', { name: 'Second' }))
    // 'c' is disabled, so Right from the last enabled tab wraps to 'a'.
    await user.keyboard('{ArrowRight}')

    // This test's subject is focus wrapping; activation mode (whether focus also
    // selects) is a learner decision covered by its own test, so assert focus only.
    expect(screen.getByRole('tab', { name: 'First' })).toHaveFocus()
  })

  it('ArrowLeft wraps from the first tab to the last enabled tab', async () => {
    const user = userEvent.setup()
    render(<BasicTabs defaultValue="a" />)

    await user.click(screen.getByRole('tab', { name: 'First' }))
    await user.keyboard('{ArrowLeft}')

    // Wraps to 'b' (last enabled — 'c' is disabled and skipped). Focus-only for the
    // same reason as the ArrowRight-wrap test above.
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus()
  })

  it('Home and End jump to the first and last enabled tabs', async () => {
    const user = userEvent.setup()
    render(<BasicTabs defaultValue="b" />)

    await user.click(screen.getByRole('tab', { name: 'Second' }))
    await user.keyboard('{End}')
    // 'c' disabled → End lands on the last ENABLED tab, 'b'.
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus()

    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'First' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('skips disabled tabs and ignores clicks on them', async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    render(<BasicTabs onValueChange={onValueChange} />)

    await user.click(screen.getByRole('tab', { name: 'Third' }))
    expect(onValueChange).not.toHaveBeenCalled()
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('only mounts the active panel’s children (lazy)', async () => {
    const mounts: string[] = []
    function Probe({ id }: { id: string }) {
      useEffect(() => {
        mounts.push(id)
      }, [id])
      return <span>probe {id}</span>
    }
    const user = userEvent.setup()
    render(
      <Tabs defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">First</Tabs.Tab>
          <Tabs.Tab value="b">Second</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel value="a">
            <Probe id="a" />
          </Tabs.Panel>
          <Tabs.Panel value="b">
            <Probe id="b" />
          </Tabs.Panel>
        </Tabs.Panels>
      </Tabs>,
    )

    expect(mounts).toEqual(['a']) // b never mounted while inactive
    expect(screen.queryByText('probe b')).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Second' }))
    expect(mounts).toEqual(['a', 'b'])
    expect(screen.queryByText('probe a')).not.toBeInTheDocument() // a unmounted
  })

  it('generates non-colliding ids across two Tabs instances', () => {
    render(
      <>
        <BasicTabs />
        <BasicTabs />
      </>,
    )
    const firstTabs = screen.getAllByRole('tab', { name: 'First' })
    expect(firstTabs).toHaveLength(2)
    expect(firstTabs[0]!.id).not.toBe(firstTabs[1]!.id)
  })

  it('works with tabs wrapped in intermediate elements', () => {
    // BasicTabs already wraps the "Second" tab in a <div>; confirm it behaves.
    render(<BasicTabs />)
    const second = screen.getByRole('tab', { name: 'Second' })
    expect(second.closest('div')).not.toHaveAttribute('role', 'tablist')
    expect(second).toHaveAttribute('role', 'tab')
  })
})
