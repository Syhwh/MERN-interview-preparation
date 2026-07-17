import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
} from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

export interface TabsProps {
  value?: string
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

interface TabEntry {
  element: HTMLElement
  disabled: boolean
}

interface TabsContextValue {
  baseId: string
  selectedValue: string | undefined
  selectValue: (value: string) => void
  tabId: (value: string) => string
  panelId: (value: string) => string
  register: (value: string, entry: TabEntry | null) => void
  /** Tabs in DOM order (enabled + disabled), for keyboard navigation. */
  orderedTabs: () => Array<{ value: string } & TabEntry>
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabsContext(component: string): TabsContextValue {
  const ctx = useContext(TabsContext)
  if (ctx === null) {
    throw new Error(
      `<Tabs.${component}> must be rendered inside a <Tabs> component.`,
    )
  }
  return ctx
}

export function Tabs({
  value,
  defaultValue,
  onValueChange,
  children,
}: TabsProps): ReactNode {
  const baseId = useId()
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState<string | undefined>(
    defaultValue,
  )
  const selectedValue = isControlled ? value : internalValue

  // Registry keyed by value; live DOM order is derived on demand so wrapper
  // elements and reordering never desync the keyboard navigation.
  const registry = useRef(new Map<string, TabEntry>())

  const register = useCallback((tabValue: string, entry: TabEntry | null) => {
    if (entry === null) registry.current.delete(tabValue)
    else registry.current.set(tabValue, entry)
  }, [])

  const orderedTabs = useCallback(
    () =>
      [...registry.current.entries()]
        .map(([tabValue, entry]) => ({ value: tabValue, ...entry }))
        .sort((a, b) =>
          a.element.compareDocumentPosition(b.element) &
          Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        ),
    [],
  )

  const selectValue = useCallback(
    (next: string) => {
      if (!isControlled) setInternalValue(next)
      onValueChange?.(next)
    },
    [isControlled, onValueChange],
  )

  const tabId = useCallback((v: string) => `${baseId}-tab-${v}`, [baseId])
  const panelId = useCallback((v: string) => `${baseId}-panel-${v}`, [baseId])

  const ctx: TabsContextValue = {
    baseId,
    selectedValue,
    selectValue,
    tabId,
    panelId,
    register,
    orderedTabs,
  }

  return <TabsContext.Provider value={ctx}>{children}</TabsContext.Provider>
}

Tabs.List = function TabsList({ children }: TabsListProps): ReactNode {
  const ctx = useTabsContext('List')

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End']
    if (!keys.includes(event.key)) return

    const enabled = ctx.orderedTabs().filter((tab) => !tab.disabled)
    if (enabled.length === 0) return

    const active = document.activeElement
    const currentIndex = enabled.findIndex((tab) => tab.element === active)
    // Fall back to the selected tab if focus isn't on a tab yet.
    const fromIndex =
      currentIndex === -1
        ? enabled.findIndex((tab) => tab.value === ctx.selectedValue)
        : currentIndex
    const base = fromIndex === -1 ? 0 : fromIndex

    let targetIndex: number
    switch (event.key) {
      case 'ArrowRight':
        targetIndex = (base + 1) % enabled.length
        break
      case 'ArrowLeft':
        targetIndex = (base - 1 + enabled.length) % enabled.length
        break
      case 'Home':
        targetIndex = 0
        break
      default: // 'End'
        targetIndex = enabled.length - 1
    }

    event.preventDefault()
    const target = enabled[targetIndex]!
    target.element.focus()
    ctx.selectValue(target.value) // automatic activation
  }

  return (
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus
    <div role="tablist" onKeyDown={onKeyDown}>
      {children}
    </div>
  )
}

Tabs.Tab = function Tab({ value, disabled = false, children }: TabProps): ReactNode {
  const ctx = useTabsContext('Tab')
  const isSelected = ctx.selectedValue === value

  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      ctx.register(value, element ? { element, disabled } : null)
      return () => ctx.register(value, null)
    },
    [ctx, value, disabled],
  )

  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={ctx.tabId(value)}
      aria-selected={isSelected}
      aria-controls={ctx.panelId(value)}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      tabIndex={isSelected ? 0 : -1}
      onClick={() => {
        if (!disabled) ctx.selectValue(value)
      }}
    >
      {children}
    </button>
  )
}

Tabs.Panels = function TabsPanels({ children }: TabsPanelsProps): ReactNode {
  // Presence check gives the descriptive out-of-context error for panels too.
  useTabsContext('Panels')
  return <>{children}</>
}

Tabs.Panel = function TabPanel({ value, children }: TabPanelProps): ReactNode {
  const ctx = useTabsContext('Panel')
  const isActive = ctx.selectedValue === value

  return (
    <div
      role="tabpanel"
      id={ctx.panelId(value)}
      aria-labelledby={ctx.tabId(value)}
      hidden={!isActive}
    >
      {/* Lazy: only the active panel mounts its subtree. */}
      {isActive ? children : null}
    </div>
  )
}
