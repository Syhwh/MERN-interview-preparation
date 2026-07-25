import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { memo, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemedButton, ThemeProvider, useTheme } from '../src/index.js'

afterEach(cleanup)

/** A tiny consumer used to exercise the explicit `setTheme` setter. */
function SetDarkButton() {
  const { setTheme } = useTheme()
  return (
    <button type="button" onClick={() => setTheme('dark')}>
      Go dark
    </button>
  )
}

const themedButton = () => screen.getByRole('button', { name: /^theme:/i })

describe('normal cases', () => {
  it('defaults to the light theme', () => {
    render(
      <ThemeProvider>
        <ThemedButton />
      </ThemeProvider>,
    )
    expect(themedButton()).toHaveTextContent('Theme: light')
    expect(themedButton()).toHaveAttribute('data-theme', 'light')
  })

  it('toggle updates every consumer', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemedButton />
      </ThemeProvider>,
    )

    await user.click(themedButton())
    expect(themedButton()).toHaveTextContent('Theme: dark')
    expect(themedButton()).toHaveAttribute('data-theme', 'dark')

    await user.click(themedButton())
    expect(themedButton()).toHaveTextContent('Theme: light')
  })

  it('setTheme sets the theme explicitly', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemedButton />
        <SetDarkButton />
      </ThemeProvider>,
    )

    expect(themedButton()).toHaveTextContent('Theme: light')
    await user.click(screen.getByRole('button', { name: /go dark/i }))
    expect(themedButton()).toHaveTextContent('Theme: dark')
  })

  it('accepts an initialTheme prop', () => {
    render(
      <ThemeProvider initialTheme="dark">
        <ThemedButton />
      </ThemeProvider>,
    )
    expect(themedButton()).toHaveTextContent('Theme: dark')
  })
})

describe('edge cases', () => {
  it('useTheme throws a clear error when used outside a ThemeProvider', () => {
    // React logs the error boundary trace to console.error — silence it so the
    // test output stays clean; the throw itself is what we assert.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => render(<ThemedButton />)).toThrow(
      /useTheme must be used within a ThemeProvider/,
    )

    errorSpy.mockRestore()
  })

  it('setTheme to the current theme is a no-op that keeps consumers stable', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider initialTheme="dark">
        <ThemedButton />
        <SetDarkButton />
      </ThemeProvider>,
    )

    await user.click(screen.getByRole('button', { name: /go dark/i }))
    expect(themedButton()).toHaveTextContent('Theme: dark')
  })
})

describe('render discipline', () => {
  it('a Provider re-render with an unchanged theme does not re-render a memoized consumer', async () => {
    // Test-owned probe: a React.memo consumer that counts its own renders.
    // If the Provider builds the context value inline (`value={{ ... }}`),
    // every Provider render mints a fresh object identity and forces ALL
    // consumers to re-render — memo cannot save them, because the context
    // payload "changed". A useMemo'd value keeps the identity stable while
    // the theme is unchanged, so the memo consumer skips those renders.
    const probe = { renders: 0 }
    const ThemeProbe = memo(function ThemeProbe() {
      probe.renders += 1
      const { theme } = useTheme()
      return <output data-testid="theme-probe">{theme}</output>
    })

    function Harness() {
      // Unrelated sibling state: bumping it re-renders the Provider
      // (fresh children element) without touching the theme.
      const [ticks, setTicks] = useState(0)
      return (
        <ThemeProvider>
          <button type="button" onClick={() => setTicks((t) => t + 1)}>
            bump ({ticks})
          </button>
          <ThemeProbe />
          <ThemedButton />
        </ThemeProvider>
      )
    }

    const user = userEvent.setup()
    render(<Harness />)
    const baseline = probe.renders
    expect(baseline).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /bump/ }))
    await user.click(screen.getByRole('button', { name: /bump/ }))
    expect(screen.getByRole('button', { name: /bump \(2\)/ })).toBeInTheDocument()

    // Context payload unchanged → the memoized consumer must not re-render.
    expect(probe.renders).toBe(baseline)

    // Sanity check that the probe is live: a real theme change re-renders it.
    await user.click(themedButton())
    expect(probe.renders).toBeGreaterThan(baseline)
    expect(screen.getByTestId('theme-probe')).toHaveTextContent('dark')
  })
})
