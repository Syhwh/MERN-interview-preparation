# Solution notes — Context Basics

## Approach

One context, defaulted to `null`:

```ts
const ThemeContext = createContext<ThemeContextValue | null>(null)
```

`ThemeProvider` holds `theme` in `useState(initialTheme)` (default `'light'`), wraps
`toggle` in a `useCallback` that uses the functional updater (so it needs no `theme`
dep and is stable), and memoizes the value object with `useMemo(..., [theme, toggle])`.
It renders the React 19 provider form `<ThemeContext value={value}>` — the context object
is itself the provider component, no `.Provider` needed.

`useTheme` reads the context and throws if it is `null`, so the null default doubles as a
"used outside a provider" detector. Consumers — including `ThemedButton` — only ever call
`useTheme()`; the context object never leaves this module.

## Key decisions & tradeoffs

- **`null` default over a fake theme object.** A real default (`{ theme: 'light',
  toggle: noop, … }`) makes a provider-less consumer *appear* to work while its `toggle`
  does nothing — a silent bug. `null` + a guard turns that into a loud, immediate error
  naming `ThemeProvider`.
- **Memoized value + `useCallback` toggle.** Context consumers re-render whenever the
  provider's value identity changes. Handing a fresh `{ theme, toggle, setTheme }` object
  every render would re-render every consumer on every provider render. Memoizing pins the
  identity to `theme` (the only thing that actually changes).
- **Functional updater in `toggle`.** `setTheme(p => p === 'light' ? 'dark' : 'light')`
  reads no outer `theme`, so `toggle` has empty deps and stays referentially stable —
  which is also what keeps the memoized value stable.
- **Custom hook as the boundary.** Keeping `ThemeContext` module-private and exposing only
  `useTheme()` means the provider's internals (add persistence, system-preference
  detection, a reducer) can change without touching a single consumer.
- **Expose both `toggle` and `setTheme`.** `toggle` is the common case; `setTheme` covers
  "set to exactly this" (restoring a saved preference, syncing to system) without callers
  reaching for a toggle-in-a-loop.

## Complexity

- O(1) per update. Only consumers that read the context re-render, and only when `theme`
  changes.

## What interviewers probe next

- *"Why does memoizing the value matter — isn't React fast?"* — Every consumer of a
  context re-renders when the provider's value identity changes, regardless of whether the
  data they read changed. An unmemoized object defeats that entirely; memoization is the
  difference between "theme changed" and "provider rendered".
- *"How would you split state and dispatch to reduce re-renders further?"* — Two contexts:
  one for `theme` (changes often), one for the stable `{ toggle, setTheme }` (never
  changes). Components that only dispatch never re-render on theme changes.
- *"How do you persist the theme?"* — Layer `useLocalStorage` (see exercise 04) as the
  provider's state, or read a saved value into `initialTheme`. The consumer contract is
  unchanged.
- *"Why not `useContext(ThemeContext)!` with a non-null assertion at call sites?"* — That
  pushes the "did you wrap it?" check onto every consumer and fails as a confusing runtime
  error deep in the tree. The guarded hook centralizes the check and the message.
