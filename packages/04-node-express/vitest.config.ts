import { defineConfig } from 'vitest/config'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget()],
  test: {
    name: '04-node-express',
    environment: 'node',
  },
})
