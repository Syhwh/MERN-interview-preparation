import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

// Type-level tests run through tsc, which cannot see Vite plugins. So this
// package switches targets via a `#ex/<exercise>` alias instead: the runtime
// alias below and the tsconfig `paths` mapping (tsconfig.solution.json) both
// point at src/ or solution/ depending on TEST_TARGET.
const target = process.env.TEST_TARGET === 'solution' ? 'solution' : 'src'

export default defineConfig({
  test: {
    name: '03-typescript',
    environment: 'node',
    exclude: [
      ...configDefaults.exclude,
      // Assessments are closed-book student work with no solution/ dir.
      ...(process.env.TEST_TARGET === 'solution' ? ['**/*-assessments/**'] : []),
      // Held-out assessment suites run only via `pnpm test:held-out`.
      ...(process.env.HELD_OUT ? [] : ['**/held-out.test.*']),
    ],
    alias: [
      {
        find: '#source-policy',
        replacement: fileURLToPath(
          new URL('../../test-utils/source-policy.ts', import.meta.url),
        ),
      },
      {
        find: /^#ex\/(.+)$/,
        replacement: fileURLToPath(
          new URL(`./exercises/$1/${target}/index.ts`, import.meta.url),
        ),
      },
    ],
    typecheck: {
      enabled: true,
      include: ['exercises/**/*.test-d.ts'],
      tsconfig: target === 'solution' ? './tsconfig.solution.json' : './tsconfig.json',
    },
  },
})
