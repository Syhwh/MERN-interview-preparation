import type { Key, ReactNode } from 'react'

export interface CardProps {
  children: ReactNode
}

export interface SlotProps {
  children: ReactNode
}

/**
 * A presentational container composed from optional named slots:
 * `Card.Header`, `Card.Body`, `Card.Footer`. Slots render in the order the
 * consumer places them and any of them may be omitted. See README.md.
 */
export function Card(_props: CardProps): ReactNode {
  throw new Error('Not implemented')
}

Card.Header = function CardHeader(_props: SlotProps): ReactNode {
  throw new Error('Not implemented')
}

Card.Body = function CardBody(_props: SlotProps): ReactNode {
  throw new Error('Not implemented')
}

Card.Footer = function CardFooter(_props: SlotProps): ReactNode {
  throw new Error('Not implemented')
}

export interface DataListProps<T> {
  items: readonly T[]
  /** Render one item. Receives the item and its index. */
  renderItem: (item: T, index: number) => ReactNode
  /** Shown when `items` is empty. Optional. */
  empty?: ReactNode
  /** Stable key per item. Defaults to the index. */
  getKey?: (item: T, index: number) => Key
}

/**
 * A generic list that delegates row rendering to a `renderItem` render prop and
 * shows `empty` when there are no items. `T` is inferred from `items`, so
 * `renderItem`'s parameter is fully typed. See README.md.
 */
export function DataList<T>(_props: DataListProps<T>): ReactNode {
  throw new Error('Not implemented')
}
