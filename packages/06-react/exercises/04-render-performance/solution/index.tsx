import { createContext, memo, useCallback, useContext, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

export interface Item {
  id: string
  label: string
}

export interface FilterableListProps {
  items: Item[]
  onSelect: (id: string) => void
  /** Instrumentation hook — every Row calls this on every render. */
  onRowRender?: (id: string) => void
}

interface RowConfig {
  showBullet: boolean
}

const RowConfigContext = createContext<RowConfig>({ showBullet: true })

function slowMatch(label: string, query: string): boolean {
  let acc = 0
  for (let i = 0; i < 200; i++) acc += i
  void acc
  return label.toLowerCase().includes(query.toLowerCase())
}

interface RowProps {
  id: string
  label: string
  selected: boolean
  style: CSSProperties
  onItemClick: (id: string) => void
  onRowRender: ((id: string) => void) | undefined
}

// FIX #1: memoized. With every prop given a stable identity (below), the
// default shallow comparison now actually holds between renders.
const Row = memo(function Row({
  id,
  label,
  selected,
  style,
  onItemClick,
  onRowRender,
}: RowProps): ReactNode {
  onRowRender?.(id)
  // FIX #5: the context value is stable now (memoized in the provider), so
  // consuming it no longer defeats memo on unrelated parent renders.
  const config = useContext(RowConfigContext)
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        style={style}
        onClick={() => onItemClick(id)}
      >
        {config.showBullet ? '• ' : ''}
        {label}
      </button>
    </li>
  )
})

// FIX #2: style is a module constant — one identity for the program's lifetime.
const ROW_STYLE: CSSProperties = { padding: 4 }

export function FilterableList({
  items,
  onSelect,
  onRowRender,
}: FilterableListProps): ReactNode {
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // FIX #3: filtered list recomputed only when items or query change.
  const visible = useMemo(
    () => items.filter((item) => slowMatch(item.label, query)),
    [items, query],
  )

  // FIX #2: stable handler identity across renders.
  const onItemClick = useCallback(
    (id: string) => {
      setSelectedIds((current) => {
        const next = new Set(current)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })
      onSelect(id)
    },
    [onSelect],
  )

  // FIX #5: stable context value — its content never changes, so it should
  // never get a new identity. Selection is deliberately kept OUT of context
  // (passed as a per-row boolean) so toggling one row can't invalidate all
  // consumers.
  const config = useMemo<RowConfig>(() => ({ showBullet: true }), [])

  return (
    <RowConfigContext.Provider value={config}>
      <div>
        <input
          aria-label="Filter"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <ul>
          {visible.map((item) => (
            // FIX #4: keyed by stable id — React moves nodes on reorder and
            // preserves per-row identity/state.
            <Row
              key={item.id}
              id={item.id}
              label={item.label}
              selected={selectedIds.has(item.id)}
              style={ROW_STYLE}
              onItemClick={onItemClick}
              onRowRender={onRowRender}
            />
          ))}
        </ul>
        <footer>{selectedIds.size} selected</footer>
      </div>
    </RowConfigContext.Provider>
  )
}
