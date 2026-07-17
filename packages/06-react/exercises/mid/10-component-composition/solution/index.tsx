import type { Key, ReactNode } from 'react'

export interface CardProps {
  children: ReactNode
}

export interface SlotProps {
  children: ReactNode
}

export function Card({ children }: CardProps): ReactNode {
  return (
    <section className="card" data-testid="card">
      {children}
    </section>
  )
}

Card.Header = function CardHeader({ children }: SlotProps): ReactNode {
  return (
    <header className="card-header" data-testid="card-header">
      {children}
    </header>
  )
}

Card.Body = function CardBody({ children }: SlotProps): ReactNode {
  return (
    <div className="card-body" data-testid="card-body">
      {children}
    </div>
  )
}

Card.Footer = function CardFooter({ children }: SlotProps): ReactNode {
  return (
    <footer className="card-footer" data-testid="card-footer">
      {children}
    </footer>
  )
}

export interface DataListProps<T> {
  items: readonly T[]
  renderItem: (item: T, index: number) => ReactNode
  empty?: ReactNode
  getKey?: (item: T, index: number) => Key
}

export function DataList<T>({
  items,
  renderItem,
  empty,
  getKey,
}: DataListProps<T>): ReactNode {
  if (items.length === 0) return empty ?? null

  return (
    <ul className="data-list">
      {items.map((item, index) => (
        <li key={getKey ? getKey(item, index) : index}>
          {renderItem(item, index)}
        </li>
      ))}
    </ul>
  )
}
