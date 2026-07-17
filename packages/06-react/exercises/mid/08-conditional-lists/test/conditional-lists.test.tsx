import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { SearchableList, type Item } from '../src/index.js'

afterEach(cleanup)

const items: Item[] = [
  { id: 'apple', label: 'Apple' },
  { id: 'apricot', label: 'Apricot' },
  { id: 'banana', label: 'Banana' },
  { id: 'cherry', label: 'Cherry' },
]

function labels(): string[] {
  return within(screen.getByRole('list', { name: 'results' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent ?? '')
}

describe('normal cases', () => {
  it('renders all items initially', () => {
    render(<SearchableList items={items} />)
    expect(labels()).toEqual(['Apple', 'Apricot', 'Banana', 'Cherry'])
  })

  it('narrows the list as you type (case-insensitive substring)', async () => {
    const user = userEvent.setup()
    render(<SearchableList items={items} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'ap')
    expect(labels()).toEqual(['Apple', 'Apricot'])
  })

  it('wraps the matched substring in <mark>, preserving original case', async () => {
    const user = userEvent.setup()
    render(<SearchableList items={items} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'err')
    const mark = screen.getByText('err')
    expect(mark.tagName).toBe('MARK')
    // The rest of the label is not inside the mark.
    expect(screen.getByRole('listitem')).toHaveTextContent('Cherry')
  })

  it('highlight is case-insensitive but keeps the label casing', async () => {
    const user = userEvent.setup()
    render(<SearchableList items={items} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'APP')
    const mark = screen.getByText('App')
    expect(mark.tagName).toBe('MARK')
  })

  it('shows no marks when the query is empty', () => {
    const { container } = render(<SearchableList items={items} />)
    expect(container.querySelectorAll('mark')).toHaveLength(0)
  })
})

describe('edge cases', () => {
  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup()
    render(<SearchableList items={items} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'zzz')
    expect(screen.queryByRole('list', { name: 'results' })).not.toBeInTheDocument()
    expect(screen.getByText('No results.')).toBeInTheDocument()
  })

  it('shows a skeleton and no result rows while loading', () => {
    render(<SearchableList items={items} isLoading />)
    expect(screen.getAllByTestId('skeleton-row').length).toBeGreaterThan(0)
    expect(screen.queryByRole('list', { name: 'results' })).not.toBeInTheDocument()
    expect(screen.queryByText('Apple')).not.toBeInTheDocument()
  })

  it('does not remount surviving rows when filtering (stable keys)', async () => {
    const mounts: string[] = []
    const user = userEvent.setup()
    render(
      <SearchableList items={items} onItemMount={(id) => mounts.push(id)} />,
    )
    // Every row mounts exactly once initially.
    expect(mounts.filter((id) => id === 'apple')).toHaveLength(1)
    expect(mounts).toHaveLength(items.length)

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'ap')
    // Apple + Apricot survive; Banana + Cherry unmount. Survivors must NOT
    // remount — an unstable key (index+query / random) would re-fire the probe.
    expect(mounts.filter((id) => id === 'apple')).toHaveLength(1)
    expect(mounts.filter((id) => id === 'apricot')).toHaveLength(1)
  })

  it('remounts a row only when it re-enters the list', async () => {
    const mounts: string[] = []
    const user = userEvent.setup()
    render(
      <SearchableList items={items} onItemMount={(id) => mounts.push(id)} />,
    )
    const box = screen.getByRole('searchbox', { name: 'Search' })

    await user.type(box, 'ap') // banana leaves
    expect(mounts.filter((id) => id === 'banana')).toHaveLength(1)

    await user.clear(box) // banana re-enters → one fresh mount
    expect(mounts.filter((id) => id === 'banana')).toHaveLength(2)
  })
})
