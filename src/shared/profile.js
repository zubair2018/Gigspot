// "Profile strength" like on social networks: how complete is this profile, and what is missing?
// Pure function (no database) so it is easy to test.
const CHECKS = [
  { key: 'name', points: 10, tip: 'Add your full name', done: p => String(p.name || '').trim().length >= 2 },
  { key: 'photo', points: 10, tip: 'Sign in with Google to show a profile photo', done: p => Boolean(p.hasPhoto) },
  { key: 'headline', points: 15, tip: 'Write a short headline', done: p => String(p.headline || '').trim().length >= 8 },
  { key: 'bio', points: 15, tip: 'Tell people about yourself (40+ characters)', done: p => String(p.bio || '').trim().length >= 40 },
  { key: 'location', points: 15, tip: 'Choose your district and town', done: p => Boolean(p.district) },
  { key: 'skills', points: 20, tip: 'Add at least 3 skills', done: p => (p.skills || []).length >= 3 },
  { key: 'portfolio', points: 15, tip: 'Add a portfolio link', done: p => (p.portfolio || []).length >= 1 },
]

export function profileCompleteness(profile = {}) {
  const missing = CHECKS.filter(check => !check.done(profile))
  const percent = CHECKS.reduce((sum, check) => sum + (check.done(profile) ? check.points : 0), 0)
  return { percent, missing: missing.map(check => check.tip) }
}

export function strengthLabel(percent) {
  if (percent >= 90) return 'All-star'
  if (percent >= 70) return 'Strong'
  if (percent >= 40) return 'Good start'
  return 'Just getting started'
}