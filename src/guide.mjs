import { route } from '../modules/routing.mjs'
import { createAttemptCounters, createReviewGate } from '../modules/privacy.mjs'

// Local demonstration codes only. They must never be submitted to a public service.
const choices = {
  hearing: { code: 18, label: 'Review hearing', query: 'Form 7 and Section 25' },
  opinion: { code: 19, label: 'Second medical opinion', query: 'Form 11' },
  detention: { code: 20, label: 'Involuntary admission', query: 'Section 22' }
}
const help = {
  interpreter: 'You could ask “Could I have an interpreter to help with this conversation?”',
  company: 'You could say “Could you stay with me for a little while?”'
}
const notices = {
  fallback: 'Try “review hearing” or “second medical opinion”, or browse the four sources.',
  urgent: 'If you are in immediate danger, ask nearby staff or local emergency services for help now. Gee cannot call for you.',
  privacy: 'Please leave out names, identifiers and private records. Try a general topic instead.'
}
const policy = { intents: [7], topics: Object.values(choices).map(item => item.code), styles: ['next'] }

export function createGuide() {
  const counters = createAttemptCounters()
  const gate = createReviewGate(policy)
  let pending
  let context = {}

  function dismiss(outcome = 'cancelled') {
    gate.clear()
    pending?.finish(outcome)
    pending = undefined
  }

  function select(id) {
    if (!pending) return null
    if (Object.hasOwn(help, id)) {
      context = { topic: id }
      dismiss('ready')
      return { message: help[id] }
    }
    const choice = choices[id]
    const selection = { intent: 7, topics: [choice.code], style: 'next', tally: false }
    const ticket = gate.preview(selection)
    return {
      message: 'Show sources for “' + choice.label + '” in this tab?',
      actions: [{
        label: 'Show sources',
        run() {
          if (!gate.confirm(ticket, selection)) return null
          context = { topic: id }
          dismiss('ready')
          return { query: choice.query }
        }
      }]
    }
  }

  function ask(words) {
    dismiss()
    pending = counters.start()
    const result = route(words, context)
    if (result.kind === 'prepared') return select(result.topics[0])
    if (result.kind === 'clarify') {
      const current = pending
      return {
        message: 'Which topic do you mean?',
        actions: result.topics.map(id => ({
          label: choices[id]?.label ?? (id === 'interpreter' ? 'Language support' : 'Someone to stay with me'),
          run: () => pending === current ? select(id) : null
        }))
      }
    }
    context = { urgent: result.kind === 'urgent' }
    dismiss(result.kind === 'fallback' ? 'unavailable' : 'ready')
    return { message: notices[result.kind] ?? notices.fallback }
  }

  return {
    ask,
    dismiss: () => dismiss(),
    clear(expired = false) {
      dismiss(expired ? 'interrupted' : 'cancelled')
      context = {}
    },
    snapshot: counters.snapshot
  }
}
