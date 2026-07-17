import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'

export type Theme = 'light' | 'dark'

export interface ThemeContextValue {
  theme: Theme
  toggle: () => void
  setTheme: (theme: Theme) => void
}

export interface ThemeProviderProps {
  children: ReactNode
  initialTheme?: Theme
}

// Default is `null` (not a fake value) so `useTheme` can detect "no provider"
// and throw, instead of silently handing back a theme that nothing controls.
const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({
  children,
  initialTheme = 'light',
}: ThemeProviderProps): ReactElement {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  const toggle = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  // Memoized so consumers don't re-render on every provider render — the object
  // identity only changes when `theme` changes. `toggle`/`setTheme` are stable.
  const value = useMemo<ThemeContextValue>(
    () => ({ theme, toggle, setTheme }),
    [theme, toggle],
  )

  // React 19: the context object itself is a valid provider component.
  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (context === null) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export function ThemedButton(): ReactElement {
  const { theme, toggle } = useTheme()
  return (
    <button type="button" data-theme={theme} onClick={toggle}>
      Theme: {theme}
    </button>
  )
}
