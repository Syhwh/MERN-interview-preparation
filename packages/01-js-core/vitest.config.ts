import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'
import { languagePick } from '../../tooling/language-pick.mjs'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget(), languagePick()],
  test: {
    name: '01-js-core',
    environment: 'node',
    exclude: [
      ...configDefaults.exclude,
      // Assessments are closed-book student work with no solution/ dir —
      // they have nothing to verify under TEST_TARGET=solution.
      ...(process.env.TEST_TARGET === 'solution'
        ? ['**/*-assessments/**']
        : []),
      // Held-out assessment suites run only via `pnpm test:held-out`.
      ...(process.env.HELD_OUT ? [] : ['**/held-out.test.*']),
    ],
    alias: {
      '#test-helpers': fileURLToPath(
        new URL('../../tooling/test-helpers.mjs', import.meta.url),
      ),
      '#source-policy': fileURLToPath(
        new URL('../../test-utils/source-policy.ts', import.meta.url),
      ),
    },
  },
})
