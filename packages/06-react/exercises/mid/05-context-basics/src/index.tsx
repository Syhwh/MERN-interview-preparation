import type { ReactElement, ReactNode } from 'react'

export type Theme = 'light' | 'dark'

export interface ThemeContextValue {
  theme: Theme
  /** Flips light <-> dark. */
  toggle: () => void
  /** Sets the theme explicitly. */
  setTheme: (theme: Theme) => void
}

export interface ThemeProviderProps {
  children: ReactNode
  /** Starting theme; defaults to 'light'. */
  initialTheme?: Theme
}

/**
 * Provides theme state to the tree below it. Holds `theme` in state and exposes
 * `toggle` + `setTheme` through context (stable value object).
 */
export function ThemeProvider(_props: ThemeProviderProps): ReactElement {
  throw new Error('Not implemented')
}

/**
 * Reads the theme context. MUST throw a clear error when called outside a
 * `ThemeProvider` (a null-context guard), so misuse fails loudly at the call
 * site instead of silently returning defaults.
 */
export function useTheme(): ThemeContextValue {
  throw new Error('Not implemented')
}

/**
 * A consumer button: shows the current theme and toggles it on click.
 */
export function ThemedButton(): ReactElement {
  throw new Error('Not implemented')
}
