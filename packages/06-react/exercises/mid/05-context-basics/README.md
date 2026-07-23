# 05 — Context Basics

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: createContext, useContext, provider pattern, custom hook guard, memoized value

## Statement

Shared UI state — theme, auth, locale — lives in context. The mid-level bar is not
"can you call `createContext`", it's the details: misuse **throws** instead of silently
working, consumers don't thrash, and a **typed custom hook** hides the context object
entirely.

Implement, in `src/index.tsx`:

```tsx
type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  toggle: () => void
  setTheme: (theme: Theme) => void
}

function ThemeProvider(props: { children: ReactNode; initialTheme?: Theme }): ReactElement
function useTheme(): ThemeContextValue
function ThemedButton(): ReactElement
```

## Requirements

1. `ThemeProvider` holds `theme` in state (default `'light'`, overridable via
   `initialTheme`) and exposes `theme`, `toggle` (flips light ↔ dark), and `setTheme`
   through context.
2. The context **value object is memoized** so its identity changes only when `theme`
   changes — `toggle`/`setTheme` are stable across renders.
3. `useTheme()` returns the context value and **throws a clear error** when called
   outside a `ThemeProvider`.
4. `ThemedButton` consumes `useTheme()`, displays the current theme (text `Theme: <t>`
   and `data-theme`), and toggles on click.
5. Multiple consumers under one provider all reflect the same, current theme.

## Edge cases you must handle

- `useTheme()` outside a provider → throws with a message naming `ThemeProvider`.
- `setTheme` to the already-current value keeps consumers correct (no flicker, no crash).
- An explicit `initialTheme` overrides the default.

## Constraints

- React 19 + TypeScript. One context, no external state libraries.
- A missing provider must be detectable — never fall back to a fake theme object that
  silently "works".
- Do not hand a fresh value object to the provider on every render.
- Consumers never import the context object directly — they go through `useTheme()`.

## Example

```tsx
<ThemeProvider initialTheme="dark">
  <Toolbar />        {/* deep inside: const { theme } = useTheme() */}
  <ThemedButton />   {/* click → toggles for everyone */}
</ThemeProvider>

// useTheme() rendered with no provider above it → throws, loudly, at dev time
```

## Run

- `pnpm vitest run packages/06-react/exercises/mid/05-context-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/05-context-basics` verifies the reference.
