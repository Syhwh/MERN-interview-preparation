import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { languagePick } from '../../tooling/language-pick.mjs'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget(), languagePick()],
  test: {
    name: '02-js-async',
    environment: 'node',
    alias: {
      '#test-helpers': fileURLToPath(
        new URL('../../tooling/test-helpers.mjs', import.meta.url),
      ),
    },
  },
})
