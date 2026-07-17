import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export interface Item {
  id: string
  label: string
}

export interface SearchableListProps {
  items: Item[]
  isLoading?: boolean
  onItemMount?: (id: string) => void
}

/** Wrap every case-insensitive occurrence of `query` in `label` with <mark>. */
function highlight(label: string, query: string): ReactNode {
  const q = query.trim()
  if (!q) return label

  const lowerLabel = label.toLowerCase()
  const lowerQuery = q.toLowerCase()
  const parts: ReactNode[] = []
  let cursor = 0
  let key = 0
  let match = lowerLabel.indexOf(lowerQuery)

  while (match !== -1) {
    if (match > cursor) parts.push(label.slice(cursor, match))
    const end = match + q.length
    // Preserve the original casing inside the mark.
    parts.push(<mark key={key++}>{label.slice(match, end)}</mark>)
    cursor = end
    match = lowerLabel.indexOf(lowerQuery, cursor)
  }
  if (cursor < label.length) parts.push(label.slice(cursor))
  return parts
}

function Row({
  item,
  query,
  onItemMount,
}: {
  item: Item
  query: string
  onItemMount: ((id: string) => void) | undefined
}): ReactNode {
  useEffect(() => {
    onItemMount?.(item.id)
    // Mount-only: fires once per mounted row, so remounts are observable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <li>{highlight(item.label, query)}</li>
}

export function SearchableList({
  items,
  isLoading = false,
  onItemMount,
}: SearchableListProps): ReactNode {
  const [query, setQuery] = useState('')

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((it) => it.label.toLowerCase().includes(q))
  }, [items, query])

  return (
    <div>
      <input
        type="search"
        aria-label="Search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {isLoading ? (
        <ul aria-label="loading" aria-busy="true">
          {[0, 1, 2].map((n) => (
            <li key={n} data-testid="skeleton-row" aria-hidden="true" />
          ))}
        </ul>
      ) : matches.length === 0 ? (
        <p>No results.</p>
      ) : (
        <ul aria-label="results">
          {matches.map((item) => (
            <Row
              key={item.id}
              item={item}
              query={query}
              onItemMount={onItemMount}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
