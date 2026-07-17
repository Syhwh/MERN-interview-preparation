import { existsSync, readFileSync } from 'node:fs'

/**
 * Vite plugin (packages 01-js-core / 02-js-async only): lets a student solve an
 * exercise in EITHER JavaScript (`src/index.js`) or TypeScript (`src/index.ts`).
 *
 * Both stubs ship side by side, each with a `// @unsolved` marker on its first line.
 * The student deletes that line from the file they choose. This plugin intercepts the
 * test's `import '../src/index.js'` and loads whichever file has been "claimed":
 *
 *   - only the .ts marker removed  -> load index.ts (student solved in TypeScript)
 *   - only the .js marker removed  -> load index.js
 *   - both removed                 -> load index.ts and warn (ambiguous)
 *   - neither removed              -> load index.js (unsolved; tests fail as normal)
 *
 * Because only the chosen file is ever imported, the untouched stub in the other
 * language is never loaded and cannot fail the run.
 *
 * Inactive under TEST_TARGET=solution, where `solution-target` rewrites /src/ ->
 * /solution/ and the JS reference implementation is always used.
 */
const MARKER = '@unsolved'

export function languagePick() {
  const active = process.env.TEST_TARGET !== 'solution'
  return {
    name: 'language-pick',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!active || !importer) return null
      if (!/\/src\/index\.js$/.test(source) && source !== '../src/index.js') return null

      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      })
      // Only act when a physical index.js exists (the dual-stub packages). In the
      // TS-only packages the import resolves straight to index.ts — leave it alone.
      if (!resolved || !resolved.id.endsWith('/index.js')) return null

      const jsPath = resolved.id
      const tsPath = jsPath.replace(/\.js$/, '.ts')
      if (!existsSync(tsPath)) return null // no TS option for this exercise

      const jsSolved = !readFileSync(jsPath, 'utf8').includes(MARKER)
      const tsSolved = !readFileSync(tsPath, 'utf8').includes(MARKER)

      if (tsSolved && !jsSolved) return tsPath
      if (tsSolved && jsSolved) {
        this.warn(
          `Both index.js and index.ts are solved for ${tsPath} — using TypeScript. ` +
            `Re-add the "// ${MARKER}" line to the file you are not using.`,
        )
        return tsPath
      }
      return jsPath // .js solved, or neither solved (fails with "Not implemented")
    },
  }
}
