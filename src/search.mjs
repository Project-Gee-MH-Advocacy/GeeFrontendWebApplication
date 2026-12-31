const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

// Keep a number bound to its own record type. "Form 25" cannot select Section 25.
export function findSources(records, query, filter = 'all') {
  const input = query.slice(0, 160).normalize('NFKC').toLowerCase()
  const tokens = normalize(input)
  const references = Array.from(input.matchAll(/\b(form|section)\s*([0-9]+(?:\.[0-9]+)*)\b/g),
    ([, kind, number]) => ({ type: kind === 'form' ? 'form' : 'law', number }))
  const terms = tokens.split(' ').filter(Boolean)
  const matches = records.filter(record => {
    if (references.length) return references.some(ref => ref.type === record.type && ref.number === record.number)
    const words = normalize(record.label).split(' ')
    return terms.every(term => words.some(word => word === term || (term.length >= 3 && word.startsWith(term))))
  })
  return {
    ids: matches.filter(record => filter === 'all' || record.type === filter).map(record => record.id),
    total: matches.length
  }
}
