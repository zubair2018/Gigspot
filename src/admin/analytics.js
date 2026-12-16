// Pure helpers for the admin dashboard (no database here, so they are easy to test).

const pad = n => String(n).padStart(2, '0')

export const dayKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export function startOfDay(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// The last n days, oldest first. Each day: { key, label, start, end } (local midnight to midnight).
export function lastNDays(n, now = new Date()) {
  const today = startOfDay(now)
  const days = []
  for (let i = n - 1; i >= 0; i -= 1) {
    const start = addDays(today, -i)
    days.push({
      key: dayKey(start),
      label: start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      start,
      end: addDays(start, 1),
    })
  }
  return days
}

export const sum = values => values.reduce((total, value) => total + Number(value || 0), 0)

// Growth versus the previous period. Returns null when there is nothing to compare with.
export function pctChange(current, previous) {
  if (!previous) return null
  return Math.round(((current - previous) / previous) * 100)
}

export function compactNumber(value) {
  const n = Number(value || 0)
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`
  return String(n)
}

// SVG polyline points for a small trend line.
export function sparkPoints(values, width = 120, height = 34, pad2 = 3) {
  if (!values.length) return ''
  const max = Math.max(...values, 1)
  const stepX = values.length > 1 ? (width - pad2 * 2) / (values.length - 1) : 0

  return values
    .map((value, index) => {
      const x = pad2 + index * stepX
      const y = height - pad2 - (value / max) * (height - pad2 * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

// Steps of a funnel with conversion rates: share of the previous step and of the first step.
export function funnelSteps(steps) {
  const top = steps[0]?.value || 0
  return steps.map((step, index) => {
    const previous = index === 0 ? step.value : steps[index - 1].value
    return {
      ...step,
      ofPrevious: previous ? Math.round((step.value / previous) * 100) : 0,
      ofTop: top ? Math.round((step.value / top) * 100) : 0,
    }
  })
}

// Merge several "recent items" lists into one timeline, newest first.
export function mergeFeed(groups, limit = 20) {
  return groups
    .flat()
    .filter(item => item && item.at instanceof Date && !Number.isNaN(item.at.getTime()))
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
}

export function csvEscape(value) {
  const text = value === null || value === undefined ? '' : String(value)
  // Cells that start with = + - @ can run formulas when opened in Excel, so they are neutralised.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

export const buildCSV = rows => rows.map(row => row.map(csvEscape).join(',')).join('\n')

// Which group does an audit-log action belong to? (used for the Activity filter)
export function actionGroup(action = '') {
  if (action.startsWith('listing_')) return 'Listings'
  if (action.startsWith('user_')) return 'Users'
  if (action.startsWith('verification_')) return 'Verification'
  if (action.startsWith('report_')) return 'Reports'
  if (action.startsWith('review_') || action.startsWith('profile_')) return 'Profiles & reviews'
  if (action.startsWith('settings')) return 'Settings'
  return 'Other'
}

export function greeting(now = new Date()) {
  const hour = now.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}