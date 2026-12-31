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
const settings = {
  hearing: 'review hearing',
  meeting: 'rights advice meeting'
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
  let clarification
  let context = {}

  function dismiss(outcome = 'cancelled') {
    gate.clear()
    pending?.finish(outcome)
    pending = undefined
    clarification = undefined
  }

  function select(id, { forTopic, step } = {}) {
    if (Object.hasOwn(help, id)) {
      context = { topic: id, forTopic }
      dismiss('ready')
      if (id === 'interpreter' && Object.hasOwn(settings, forTopic)) {
        return { message: `You could ask “Could I have an interpreter for my ${settings[forTopic]}?”` }
      }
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
          context = { topic: id, step }
          dismiss('ready')
          return { query: choice.query }
        }
      }]
    }
  }

  function clarify(result) {
    // Showing choices completes the lookup. Only the active view can consume a choice.
    dismiss('ready')
    const current = Symbol()
    clarification = current
    const options = result.settings ?? result.topics
    return {
      message: result.settings ? 'Where do you need an interpreter?' : 'Which topic do you mean?',
      actions: options.map(id => ({
        label: result.settings
          ? 'At my ' + settings[id]
          : choices[id]?.label ?? (id === 'interpreter' ? 'Language support' : 'Someone to stay with me'),
        run() {
          if (clarification !== current) return null
          clarification = undefined
          return result.settings ? select('interpreter', { forTopic: id }) : select(id)
        }
      }))
    }
  }

  function ask(words) {
    // Submit clears the input synchronously. A second click must preserve the first view.
    if (typeof words !== 'string' || !words.trim()) return null
    dismiss()
    pending = counters.start()
    const result = route(words, context)
    if (result.kind === 'prepared') return select(result.topics[0], result)
    if (result.kind === 'clarify') return clarify(result)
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
