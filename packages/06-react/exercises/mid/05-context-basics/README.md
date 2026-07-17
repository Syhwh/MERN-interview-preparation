# 05 — Context Basics

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: createContext, useContext, provider pattern, custom hook guard, memoized value

## Statement

Shared UI state — theme, auth, locale — lives in context. The mid-level bar is not
"can you call `createContext`", it's the details: a **null default** so misuse throws
instead of silently working, a **memoized value** so consumers don't thrash, and a
**typed custom hook** that hides the context object entirely.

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
   outside a `ThemeProvider` (the context's default is `null`, and the hook guards it).
4. `ThemedButton` consumes `useTheme()`, displays the current theme (text `Theme: <t>`
   and `data-theme`), and toggles on click.
5. Multiple consumers under one provider all reflect the same, current theme.

## Edge cases you must handle

- `useTheme()` outside a provider → throws with a message naming `ThemeProvider`.
- `setTheme` to the already-current value keeps consumers correct (no flicker, no crash).
- An explicit `initialTheme` overrides the default.

## Constraints

- React 19 + TypeScript. One context, no external state libraries.
- The context default is `null` (or an internal sentinel), never a fake theme object —
  that is what lets `useTheme` detect missing providers.
- Memoize the provider value with `useMemo`; wrap `toggle` in `useCallback`. Do not
  hand a fresh object to the provider on every render.
- Consumers never import the context object directly — they go through `useTheme()`.

## Example

```tsx
<ThemeProvider initialTheme="dark">
  <Toolbar />        {/* deep inside: const { theme } = useTheme() */}
  <ThemedButton />   {/* click → toggles for everyone */}
</ThemeProvider>

// useTheme() rendered with no provider above it → throws, loudly, at dev time
```

## What a strong answer looks like

- **Null default + guard**: `createContext<ThemeContextValue | null>(null)` and a
  `if (ctx === null) throw` in `useTheme`, so a missing provider fails at the call site
  with a helpful message instead of returning a silent default.
- **Memoized value**: `useMemo(() => ({ theme, toggle, setTheme }), [theme, toggle])`
  plus a `useCallback` `toggle` — every consumer would re-render on each provider render
  otherwise.
- **The custom hook is the public API**: the context object stays module-private;
  consumers only ever see `useTheme()`, so the provider internals can change freely.
- **Functional state updates** in `toggle` (`setTheme(p => …)`), so it needs no `theme`
  dependency and stays stable.
- Uses the React 19 provider form (`<ThemeContext value={…}>`) — no `.Provider` needed.

## Run

- `pnpm vitest run packages/06-react/exercises/mid/05-context-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/06-react/exercises/mid/05-context-basics` verifies the reference.
