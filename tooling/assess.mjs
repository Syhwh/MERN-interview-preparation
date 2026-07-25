#!/usr/bin/env node
/**
 * Advisory assessment runner: `pnpm assess <pkg> <tier>`
 * e.g. `pnpm assess 01 mid` · `pnpm assess js-core placement` · `pnpm assess 03 placement`
 *
 * Runs the visible suite, then the held-out suite, for every assessment under the
 * matching `packages/<pkg>/<PREFIX>-assessments/<tier>/`. Prints pass/fail per suite.
 * No lockout — gating is advisory. Rubric-dimension grading is the
 * assessment-evaluator agent's job (see ASSESSMENT_RUBRIC.md).
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const [pkgArg, tierArg] = process.argv.slice(2)
if (!pkgArg || !tierArg) {
  console.error('Usage: pnpm assess <pkg> <tier>   e.g. pnpm assess 01 mid · pnpm assess js-async placement')
  process.exit(2)
}

const pkgDir = readdirSync('packages').find((d) => d.includes(pkgArg))
if (!pkgDir) {
  console.error(`No package matching "${pkgArg}" under packages/`)
  process.exit(2)
}
const assessRoot = readdirSync(join('packages', pkgDir)).find((d) => d.endsWith('-assessments'))
if (!assessRoot) {
  console.error(`${pkgDir} has no *-assessments/ directory yet`)
  process.exit(2)
}
const tierDir = join('packages', pkgDir, assessRoot, tierArg)
if (!existsSync(tierDir)) {
  console.error(`No ${tierArg}/ tier under ${join('packages', pkgDir, assessRoot)}`)
  process.exit(2)
}

// placement/ is itself a single assessment; other tiers hold <nn>-<slug> folders.
const targets = existsSync(join(tierDir, 'test')) ? [tierDir] : readdirSync(tierDir).map((d) => join(tierDir, d)).filter((d) => existsSync(join(d, 'test')) || existsSync(join(d, 'README.md')))

const run = (label, env, path) => {
  const res = spawnSync('pnpm', ['vitest', 'run', path], {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
  return { label, ok: res.status === 0 }
}

const results = []
for (const t of targets) {
  results.push(run(`${t} [visible]`, {}, t))
  const heldOut = join(t, 'test')
  const hasHeldOut = existsSync(heldOut) && readdirSync(heldOut).some((f) => f.startsWith('held-out'))
  if (hasHeldOut) results.push(run(`${t} [held-out]`, { HELD_OUT: '1' }, t))
}

console.log('\n── assessment summary ──')
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.label}`)
console.log('\nAdvisory only — for the rubric verdict, ask the assessment-evaluator agent.')
process.exit(results.every((r) => r.ok) ? 0 : 1)
