import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { solutionTarget } from '../../tooling/solution-target.mjs'

export default defineConfig({
  plugins: [solutionTarget(), react()],
  test: {
    name: '06-react',
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
  },
})
