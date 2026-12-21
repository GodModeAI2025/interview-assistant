import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  artifact,
  engines,
  launch,
  hash,
  source,
  server,
  setup,
  file,
  http,
  runTools,
  safe
} from './driver.mjs'
import * as flows from './flows.mjs'
import * as media from './media.mjs'
import * as appearance from './appearance.mjs'
import * as controls from './controls.mjs'
import * as optional from './optional.mjs'
const tests = { ...flows, ...media, ...appearance, ...controls, ...optional }
const web = new Set(['http', 'syncweb', 'apple', 'share', 'tab', 'liveAI'])
const selected = (
  process.env.CASES ||
  Object.keys(tests)
    .filter((k) => !['apple', 'mic', 'share', 'tab', 'tabFile', 'liveAI', 'voice'].includes(k))
    .join(',')
).split(',')
const which = (process.env.ENGINES || Object.keys(engines).join(',')).split(',')
const summary = { sha256: hash, bytes: source.length, versions: {}, cases: [] }
for (const name of selected) if (typeof tests[name] !== 'function') throw Error('Unbekannter Fall ' + name)
await setup()
try {
  for (const engine of which) {
    const b = await launch(engine)
    summary.versions[engine] = b.version()
    try {
      for (const name of selected) {
        const ctx = runTools(b, engine, name, web.has(name) ? http : file)
        let failure
        try {
          await tests[name](ctx)
        } catch (e) {
          failure = e
        }
        const proof = await ctx.finish(failure)
        const row = { engine, name, ok: proof.ok, checks: proof.checks.length }
        summary.cases.push(row)
        console.log(
          row.ok ? 'OK' : 'FEHLER',
          engine,
          name,
          row.checks,
          safe(proof.error || proof.errors.join(' ') || (!proof.ok ? proof.requests.join(' ') : '')).slice(
            0,
            395
          )
        )
      }
    } finally {
      await b.close()
    }
  }
} finally {
  server.close()
  server.closeAllConnections()
}
await writeFile(join(artifact, 'bilanz.json'), JSON.stringify(summary, null, 2))
const errors = summary.cases.filter((x) => !x.ok)
console.log(
  summary.cases.length +
    ' Fälle · ' +
    summary.cases.reduce((n, r) => n + r.checks, 0) +
    ' Prüfungen · ' +
    errors.length +
    ' Fälle mit Abweichung'
)
if (errors.length) process.exitCode = 1
