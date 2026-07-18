import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { languagePick } from '../../tooling/language-pick.mjs'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget(), languagePick()],
  test: {
    name: '01-js-core',
    environment: 'node',
    alias: {
      '#test-helpers': fileURLToPath(
        new URL('../../tooling/test-helpers.mjs', import.meta.url),
      ),
    },
  },
})
