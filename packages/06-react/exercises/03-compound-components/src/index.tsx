import type { ReactNode } from 'react'

export interface TabsProps {
  /** Controlled selected value. */
  value?: string
  /** Uncontrolled initial value. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  children: ReactNode
}

export interface TabsListProps {
  children: ReactNode
}

export interface TabProps {
  value: string
  disabled?: boolean
  children: ReactNode
}

export interface TabsPanelsProps {
  children: ReactNode
}

export interface TabPanelProps {
  value: string
  children: ReactNode
}

/**
 * Accessible compound Tabs. See README.md for the full contract:
 * controlled/uncontrolled, ARIA roles + id handshake, roving tabindex,
 * automatic-activation keyboard nav with wraparound, lazy panels.
 */
export function Tabs(_props: TabsProps): ReactNode {
  throw new Error('Not implemented')
}

Tabs.List = function TabsList(_props: TabsListProps): ReactNode {
  throw new Error('Not implemented')
}

Tabs.Tab = function Tab(_props: TabProps): ReactNode {
  throw new Error('Not implemented')
}

Tabs.Panels = function TabsPanels(_props: TabsPanelsProps): ReactNode {
  throw new Error('Not implemented')
}

Tabs.Panel = function TabPanel(_props: TabPanelProps): ReactNode {
  throw new Error('Not implemented')
}
