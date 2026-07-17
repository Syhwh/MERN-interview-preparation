import { createContext, useContext, useState } from 'react'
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

/**
 * Static per-row display config. Constant in meaning, but the provider below
 * hands out a *fresh object* every render — sin #5.
 */
interface RowConfig {
  showBullet: boolean
}

const RowConfigContext = createContext<RowConfig>({ showBullet: true })

/**
 * Artificially expensive comparator — stands in for a real costly match
 * (locale-aware, fuzzy, etc.). Cheap enough that tests stay fast; the point is
 * that it runs for every item on every render when it isn't memoized.
 */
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

// SIN #1: Row is a plain component — it re-renders whenever the parent does,
// and (SIN #5) it consumes a context whose value changes every render.
function Row({ id, label, selected, style, onItemClick, onRowRender }: RowProps): ReactNode {
  onRowRender?.(id)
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
}

export function FilterableList({
  items,
  onSelect,
  onRowRender,
}: FilterableListProps): ReactNode {
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // SIN #3: filtered inline with the expensive comparator, no useMemo —
  // recomputed on every keystroke AND every unrelated re-render.
  const visible = items.filter((item) => slowMatch(item.label, query))

  // SIN #2: new function identity on every render.
  const onItemClick = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    onSelect(id)
  }

  // SIN #2 (cont.): new style object on every render.
  const rowStyle: CSSProperties = { padding: 4 }

  // SIN #5: fresh context value object every render.
  const config: RowConfig = { showBullet: true }

  return (
    <RowConfigContext.Provider value={config}>
      <div>
        <input
          aria-label="Filter"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <ul>
          {visible.map((item, index) => (
            // SIN #4: keyed by index.
            <Row
              key={index}
              id={item.id}
              label={item.label}
              selected={selectedIds.has(item.id)}
              style={rowStyle}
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
