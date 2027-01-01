import { findSources } from './search.mjs'

const byId = id => document.getElementById(id)
const search = byId('search')
const rows = Array.from(byId('results').children)
const filters = Array.from(document.querySelectorAll('button[data-filter]'))
const records = rows.map(row => ({ ...row.dataset, id: row.id, label: row.textContent }))
let filter = 'all'
let guide
let timer

function showMatches() {
  const { ids, total } = findSources(records, search.value, filter)
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === filter))
  for (const row of rows) row.hidden = !ids.includes(row.id)
  byId('status').textContent = ids.length + (ids.length === 1 ? ' source' : ' sources')
  byId('empty').hidden = ids.length !== 0
  byId('empty').textContent = total ? 'Choose All to see the matching sources.' : 'No match. Try a form number or a shorter phrase.'
}

function resetDecision() {
  guide?.dismiss()
  byId('decisions').replaceChildren()
  byId('notice').textContent = ''
}

function clear(expired = false) {
  clearTimeout(timer)
  guide?.clear(expired)
  resetDecision()
  byId('topic').value = ''
  byId('guide').open = false
  search.value = ''
  filter = 'all'
  showMatches()
}

function touch() {
  clearTimeout(timer)
  timer = setTimeout(() => clear(true), 15 * 60 * 1000)
}

function display(view) {
  if (!view) return
  const actions = byId('decisions')
  actions.replaceChildren()
  byId('notice').textContent = view.message ?? ''
  if (view.query) {
    filter = 'all'
    search.value = view.query
    byId('topic').value = ''
    byId('guide').open = false
    showMatches()
    search.focus()
    touch()
    return
  }
  for (const option of view.actions ?? []) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = option.label
    button.addEventListener('click', () => display(option.run()))
    actions.append(button)
  }
  if (view.actions?.length) {
    const cancel = document.createElement('button')
    cancel.type = 'button'
    cancel.textContent = 'Cancel'
    cancel.addEventListener('click', () => { resetDecision(); byId('topic').focus() })
    actions.append(cancel)
    actions.firstElementChild.focus()
  } else {
    byId('topic').focus()
  }
}

async function enableGuide() {
  const { createGuide } = await import('./guide.mjs')
  guide = createGuide()
  const input = byId('topic')
  input.addEventListener('input', () => { touch(); resetDecision() })
  byId('guide').addEventListener('toggle', () => {
    if (!byId('guide').open) { input.value = ''; resetDecision() }
  })
  byId('choose').addEventListener('click', () => {
    const view = guide.ask(input.value)
    if (!view) return
    touch()
    input.value = ''
    display(view)
  })
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return
    // The lookup focuses a new button. Do not also activate it with this Enter.
    event.preventDefault()
    if (!event.repeat) byId('choose').click()
  })
  byId('decisions').addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  })
  byId('guide').hidden = false
}

if (records.length === 0 || records.some(row => !row.id || !row.type || !row.number)) {
  byId('failure').hidden = false
} else {
  search.addEventListener('input', () => { touch(); resetDecision(); showMatches() })
  byId('clear').addEventListener('click', () => { clear(); search.focus() })
  for (const button of filters) {
    button.addEventListener('click', () => { touch(); filter = button.dataset.filter; showMatches() })
  }
  showMatches()
  byId('tools').hidden = false
  enableGuide().catch(() => {
    byId('failure').textContent = 'Topic suggestions are unavailable. You can still search above.'
    byId('failure').hidden = false
  })
  window.addEventListener('pagehide', () => clear(true))
  window.addEventListener('pageshow', event => { if (event.persisted) clear(true) })
}
