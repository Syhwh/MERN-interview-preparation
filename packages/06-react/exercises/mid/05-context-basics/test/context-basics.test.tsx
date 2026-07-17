import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
