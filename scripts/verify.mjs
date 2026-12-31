import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'

const root = resolve(process.argv[2] ?? 'dist')
const files = ['index.html', 'style.css', 'src/search.mjs', 'src/page.mjs', 'src/guide.mjs',
  'modules/privacy.mjs', 'modules/routing.mjs']
let bytes = 0
for (const file of files) {
  const content = await readFile(resolve(root, file), 'utf8')
  bytes += gzipSync(content).byteLength
  if (file.endsWith('.mjs')) {
    assert.doesNotMatch(content, /\b(fetch|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|innerHTML|indexedDB)\b/)
  }
}
assert.ok(bytes <= 16384, 'Review the 16 KiB compressed asset budget before shipping')
const { createGuide } = await import(pathToFileURL(resolve(root, 'src/guide.mjs')))
const guide = createGuide()
const options = guide.ask('Form 7 or Form 11?')
assert.equal(options.actions.length, 2)
const preview = options.actions.find(action => action.label === 'Review hearing').run()
const confirm = preview.actions[0].run
assert.deepEqual(confirm(), { query: 'Form 7 and Section 25' })
assert.equal(confirm(), null)
const stale = guide.ask('simpler').actions[0].run
guide.clear()
assert.equal(stale(), null)
const unrelated = guide.ask('orchard')
assert.equal(unrelated.actions, undefined)
const sensitive = guide.ask('MHRB patient ID 123456')
assert.equal(sensitive.actions, undefined)
assert.doesNotMatch(sensitive.message, /123456/)
const interrupted = guide.ask('second opinion').actions[0].run
guide.clear(true)
assert.equal(interrupted(), null)
assert.deepEqual(guide.snapshot(), { started: 5, ready: 2, unavailable: 1, cancelled: 1,
  timed_out: 0, interrupted: 1, rephrased: 0 })
console.log('Verified the local guide and five attempt outcomes. Asset bytes after gzip:', bytes)
