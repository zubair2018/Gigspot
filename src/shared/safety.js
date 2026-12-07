// Auto-moderation: the #1 scam on job platforms is a "client" asking the WORKER to pay a fee.
// This phrase list is checked here (friendly message) AND mirrored in firestore.rules (hard block),
// so such gigs never reach a human moderator. Keep both lists identical.
export const FEE_SCAM_PHRASES = [
  'registration fee',
  'registration charge',
  'security deposit',
  'refundable deposit',
  'processing fee',
  'joining fee',
  'training fee',
  'pay to join',
  'pay first',
]

export function looksLikeFeeScam(text = '') {
  const lower = String(text).toLowerCase()
  return FEE_SCAM_PHRASES.some(phrase => lower.includes(phrase))
}

// Same phrases as one regular expression for firestore.rules.
export const FEE_SCAM_RULE_REGEX = `(?s).*(${FEE_SCAM_PHRASES.join('|')}).*`