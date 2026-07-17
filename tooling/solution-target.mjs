/**
 * Vite plugin: when TEST_TARGET=solution, redirects any import that resolves
 * into an exercise's `src/` directory to the sibling `solution/` directory.
 *
 * Tests always import from `../src/index.js` (the candidate's stub). Running
 * `pnpm test:solutions` re-points those imports at the reference solution so
 * the reference implementations stay continuously verified.
 *
 * Convention required: `solution/` mirrors the file layout of `src/`.
 */
export function solutionTarget() {
  const active = process.env.TEST_TARGET === 'solution'
  return {
    name: 'solution-target',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!active || !importer) return null
      // Only rewrite relative imports that mention a src/ segment.
      if (!/^\.\.?\//.test(source) || !/(^|\/)src\//.test(source)) return null
      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      })
      if (!resolved || !resolved.id.includes('/src/')) return null
      return resolved.id.replace('/src/', '/solution/')
    },
  }
}
