import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Card, DataList } from '../src/index.js'

afterEach(cleanup)

describe('normal cases', () => {
  it('renders header, body, and footer slots in composition order', () => {
    render(
      <Card>
        <Card.Header>Head</Card.Header>
        <Card.Body>Body</Card.Body>
        <Card.Footer>Foot</Card.Footer>
      </Card>,
    )
    const card = screen.getByTestId('card')
    expect(card).toHaveTextContent('HeadBodyFoot')
    expect(within(card).getByTestId('card-header')).toHaveTextContent('Head')
    expect(within(card).getByTestId('card-body')).toHaveTextContent('Body')
    expect(within(card).getByTestId('card-footer')).toHaveTextContent('Foot')
  })

  it('slots are optional', () => {
    render(
      <Card>
        <Card.Body>Only body</Card.Body>
      </Card>,
    )
    expect(screen.getByTestId('card-body')).toHaveTextContent('Only body')
    expect(screen.queryByTestId('card-header')).not.toBeInTheDocument()
    expect(screen.queryByTestId('card-footer')).not.toBeInTheDocument()
  })

  it('respects whatever order the consumer composes slots in', () => {
    render(
      <Card>
        <Card.Footer>Foot</Card.Footer>
        <Card.Header>Head</Card.Header>
      </Card>,
    )
    // The card just renders children; order follows the JSX, not a fixed layout.
    expect(screen.getByTestId('card')).toHaveTextContent('FootHead')
  })

  it('DataList calls renderItem once per item with the item and its index', () => {
    const renderItem = vi.fn((item: string) => <span>{item}</span>)
    render(<DataList items={['a', 'b', 'c']} renderItem={renderItem} />)

    expect(renderItem).toHaveBeenCalledTimes(3)
    expect(renderItem).toHaveBeenNthCalledWith(1, 'a', 0)
    expect(renderItem).toHaveBeenNthCalledWith(2, 'b', 1)
    expect(renderItem).toHaveBeenNthCalledWith(3, 'c', 2)
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'a',
      'b',
      'c',
    ])
  })

  it('DataList renders complex items via renderItem', () => {
    const users = [
      { id: '1', name: 'Ada' },
      { id: '2', name: 'Linus' },
    ]
    render(
      <DataList
        items={users}
        getKey={(u) => u.id}
        renderItem={(u) => <span>{u.name}</span>}
      />,
    )
    expect(screen.getByText('Ada')).toBeInTheDocument()
    expect(screen.getByText('Linus')).toBeInTheDocument()
  })
})

describe('edge cases', () => {
  it('DataList shows the empty fallback when there are no items', () => {
    render(
      <DataList
        items={[]}
        renderItem={() => null}
        empty={<p>Nothing here</p>}
      />,
    )
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('DataList with no items and no empty prop renders nothing', () => {
    const renderItem = vi.fn(() => <span>x</span>)
    const { container } = render(
      <DataList items={[]} renderItem={renderItem} />,
    )
    expect(container).toBeEmptyDOMElement()
    expect(renderItem).not.toHaveBeenCalled()
  })

  it('an empty Card renders no slots', () => {
    render(<Card>{null}</Card>)
    expect(screen.getByTestId('card')).toBeEmptyDOMElement()
  })

  it('infers the item type in renderItem (compile-time check)', () => {
    const users = [{ id: '1', name: 'Ada' }]
    // `u` is inferred as { id: string; name: string } — calling a string method
    // on `name` type-checks only if inference works.
    render(
      <DataList items={users} renderItem={(u) => <span>{u.name.toUpperCase()}</span>} />,
    )
    expect(screen.getByText('ADA')).toBeInTheDocument()

    // Type-only (never rendered): a non-existent property must be a compile error.
    const _typeCheck = () => (
      <DataList
        items={users}
        // @ts-expect-error `age` does not exist on the inferred item type
        renderItem={(u) => <span>{u.age}</span>}
      />
    )
    void _typeCheck
  })
})
