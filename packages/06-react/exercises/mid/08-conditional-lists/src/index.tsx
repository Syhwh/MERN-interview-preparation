import type { ReactNode } from 'react'

export interface Item {
  id: string
  label: string
}

export interface SearchableListProps {
  items: Item[]
  /** When true, show a loading skeleton instead of the results. */
  isLoading?: boolean
  /**
   * Test probe. Called with an item's id the first time its row mounts. Lets
   * tests prove surviving rows are keyed stably (they don't remount when the
   * filter narrows). Production code omits it.
   */
  onItemMount?: (id: string) => void
}

/**
 * A search box over `items`: matching rows highlight the matched substring with
 * `<mark>`, an empty state shows when nothing matches, and a skeleton shows while
 * `isLoading`. Rows are keyed by `id` so survivors don't remount across filters.
 * See README.md for the accessible names.
 */
export function SearchableList(_props: SearchableListProps): ReactNode {
  throw new Error('Not implemented')
}
