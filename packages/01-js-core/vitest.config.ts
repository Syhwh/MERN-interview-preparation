import { defineConfig } from 'vitest/config'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget()],
  test: {
    name: '01-js-core',
    environment: 'node',
  },
})
