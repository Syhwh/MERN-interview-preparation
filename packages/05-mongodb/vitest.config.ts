import { defineConfig } from 'vitest/config'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget()],
  test: {
    name: '05-mongodb',
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 120_000,
    // One mongod per file is expensive; keep files sequential.
    fileParallelism: false,
  },
})
