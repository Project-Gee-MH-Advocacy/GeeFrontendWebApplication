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
  if (file === 'index.html') {
    assert.match(content, /<p class="support">[\s\S]*?immediate danger[\s\S]*?cannot call for you\.<\/p>/)
  }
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
// The page clears the topic on submit. A second click should leave the ticket intact.
const review = createGuide()
const show = review.ask('Form 7').actions[0].run
assert.equal(review.ask(''), null)
assert.equal(review.ask('  '), null)
assert.deepEqual(show(), { query: 'Form 7 and Section 25' })
assert.equal(review.snapshot().started, 1)
assert.equal(review.snapshot().ready, 1)

const topics = createGuide()
const first = topics.ask('Form 7 or Form 11?')
assert.equal(topics.snapshot().ready, 1)
topics.dismiss()
assert.equal(first.actions[0].run(), null)
assert.equal(topics.snapshot().cancelled, 0)
const second = topics.ask('Form 7 or Form 11?')
const next = second.actions[0].run()
assert.equal(second.actions[1].run(), null)
assert.deepEqual(next.actions[0].run(), { query: 'Form 7 and Section 25' })
assert.equal(topics.snapshot().started, 2)
assert.equal(topics.snapshot().ready, 2)

const language = createGuide()
const places = language.ask('An interpreter for my hearing or rights advice meeting?')
assert.deepEqual(places.actions.map(option => option.label), ['At my review hearing', 'At my rights advice meeting'])
assert.match(places.actions[1].run().message, /interpreter for my rights advice meeting/)
assert.equal(places.actions[0].run(), null)
assert.match(language.ask('simpler').message, /rights advice meeting/)
assert.match(language.ask('For my hearing').message, /interpreter for my review hearing/)
assert.match(language.ask('simpler').message, /review hearing/)
assert.equal(language.snapshot().started, 4)
assert.equal(language.snapshot().ready, 4)
language.clear()
assert.doesNotMatch(language.ask('interpreter').message, /meeting|hearing/)
console.log('Verified five baseline attempts and guide regressions. Asset bytes after gzip:', bytes)
