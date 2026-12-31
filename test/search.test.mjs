import test from 'node:test'
import assert from 'node:assert/strict'
import { findSources } from '../src/search.mjs'

const pair = [
  { id: 'form7', type: 'form', number: '7', label: 'Form 7 Review hearing' },
  { id: 'review', type: 'law', number: '25', label: 'Section 25 Review panel' }
]
const records = pair.concat({ id: 'form11', type: 'form', number: '11', label: 'Form 11 Second opinion' })

test('paired references are unique in catalogue order, independent of punctuation and query order', () => {
  for (const query of ['Form 7 and section 25', 'SECTION 25; form7.', 'Form 7, Form 7 + Section 25']) {
    assert.deepEqual(findSources(records, query), { ids: ['form7', 'review'], total: 2 })
  }
  assert.deepEqual(findSources(records, 'Form 7.'), { ids: ['form7'], total: 1 })
})

test('filtering retains the unfiltered count and a reset restores the catalogue', () => {
  assert.deepEqual(findSources(pair, 'Form 7 and Section 25', 'form'), { ids: ['form7'], total: 2 })
  assert.deepEqual(findSources(pair, 'section 25', 'form'), { ids: [], total: 1 })
  assert.deepEqual(findSources(pair, ''), { ids: ['form7', 'review'], total: 2 })
})

test('no cross-type collisions, substring numbers or query echo', () => {
  for (const query of ['form 25', 'section 7', 'form 70', 'Form 7.1', 'section 25.3', '1', 'orchard', '<img onerror=prompt()>']) {
    assert.deepEqual(findSources(records, query), { ids: [], total: 0 })
  }
  assert.deepEqual(findSources(records, 'second opini').ids, ['form11'])
  assert.deepEqual(findSources(records, 'review').ids, ['form7', 'review'])
})
