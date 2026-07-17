import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FilterableList, type Item } from '../src/index.js'

afterEach(cleanup)

function makeItems(n: number, prefix = 'item-'): Item[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `id-${i}`,
    label: `${prefix}${i}`,
  }))
}

/** ids passed to onRowRender since the last mockClear(). */
function renderedIds(onRowRender: ReturnType<typeof vi.fn>): string[] {
  return onRowRender.mock.calls.map((call) => call[0] as string)
}

describe('behavior', () => {
  it('renders every item initially', () => {
    render(<FilterableList items={makeItems(5)} onSelect={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(5)
    expect(screen.getByRole('button', { name: /item-0$/ })).toBeInTheDocument()
  })

  it('filters the list by case-insensitive substring', async () => {
    const user = userEvent.setup()
    render(
      <FilterableList
        items={[
          { id: '1', label: 'Apple' },
          { id: '2', label: 'Banana' },
          { id: '3', label: 'Apricot' },
        ]}
        onSelect={() => {}}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Filter' }), 'ap')
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(2) // Apple, Apricot
    expect(screen.queryByRole('button', { name: /Banana/ })).not.toBeInTheDocument()
  })

  it('selecting a row calls onSelect and updates the footer count', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<FilterableList items={makeItems(3)} onSelect={onSelect} />)

    await user.click(screen.getByRole('button', { name: /item-1$/ }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('id-1')
    expect(screen.getByRole('button', { name: /item-1$/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('1 selected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /item-2$/ }))
    expect(screen.getByText('2 selected')).toBeInTheDocument()
  })

  it('toggles selection off on a second click', async () => {
    const user = userEvent.setup()
    render(<FilterableList items={makeItems(3)} onSelect={() => {}} />)

    await user.click(screen.getByRole('button', { name: /item-0$/ }))
    expect(screen.getByText('1 selected')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /item-0$/ }))
    expect(screen.getByText('0 selected')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /item-0$/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('clearing the filter restores the full list', async () => {
    const user = userEvent.setup()
    render(<FilterableList items={makeItems(4)} onSelect={() => {}} />)
    const input = screen.getByRole('textbox', { name: 'Filter' })

    await user.type(input, 'item-1')
    expect(screen.getAllByRole('button')).toHaveLength(1)
    await user.clear(input)
    expect(screen.getAllByRole('button')).toHaveLength(4)
  })
})

describe('performance', () => {
  it('a keystroke that does not change the visible set re-renders zero rows', async () => {
    const onRowRender = vi.fn()
    const user = userEvent.setup()
    // All 10 labels contain "item-", so "item" and "item-" match the same set.
    render(
      <FilterableList
        items={makeItems(10)}
        onSelect={() => {}}
        onRowRender={onRowRender}
      />,
    )

    await user.type(screen.getByRole('textbox', { name: 'Filter' }), 'item')
    onRowRender.mockClear()

    await user.type(screen.getByRole('textbox', { name: 'Filter' }), '-')

    // Visible set unchanged → no row should re-render or remount.
    expect(renderedIds(onRowRender)).toEqual([])
  })

  it('selecting one row re-renders only that row', async () => {
    const onRowRender = vi.fn()
    const user = userEvent.setup()
    render(
      <FilterableList
        items={makeItems(20)}
        onSelect={() => {}}
        onRowRender={onRowRender}
      />,
    )

    onRowRender.mockClear()
    await user.click(screen.getByRole('button', { name: /item-7$/ }))

    const rerendered = renderedIds(onRowRender)
    expect(rerendered.length).toBeGreaterThan(0)
    // Only the toggled row's `selected` prop changed.
    expect(new Set(rerendered)).toEqual(new Set(['id-7']))
  })

  it('reordering items with the same ids re-renders zero rows', () => {
    const onRowRender = vi.fn()
    const onSelect = () => {} // stable across rerenders — only `items` changes
    const items = makeItems(10)
    const { rerender } = render(
      <FilterableList items={items} onSelect={onSelect} onRowRender={onRowRender} />,
    )

    onRowRender.mockClear()
    const reordered = [...items].reverse()
    rerender(
      <FilterableList
        items={reordered}
        onSelect={onSelect}
        onRowRender={onRowRender}
      />,
    )

    // id keys + memo → React moves nodes, no row re-renders.
    expect(renderedIds(onRowRender)).toEqual([])
  })

  it('initial mount renders each visible row exactly once', () => {
    const onRowRender = vi.fn()
    render(
      <FilterableList items={makeItems(50)} onSelect={() => {}} onRowRender={onRowRender} />,
    )

    const ids = renderedIds(onRowRender)
    expect(ids).toHaveLength(50)
    expect(new Set(ids).size).toBe(50) // each id exactly once
  })
})
