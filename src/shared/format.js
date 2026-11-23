const rupees = value => `₹${Number(value || 0).toLocaleString('en-IN')}`

export const money = rupees

// A gig is "paid" unless its owner marked it unpaid. Legacy gigs (no budgetType) are paid.
export function isPaid(listing) {
  return listing?.budgetType !== 'unpaid'
}

// One consistent way to show pay everywhere (cards, detail page, admin).
export function formatPay(listing) {
  if (!listing) return ''

  if (listing.budgetType === 'unpaid') return 'Unpaid'
  if (listing.budgetType === 'negotiable') return 'Negotiable'

  const min = Number(listing.payMin || 0)
  const max = Number(listing.payMax || 0)
  const unit = listing.budgetType === 'hourly' ? '/hour' : listing.payType || ''
  const amount = min === max ? rupees(min) : `${rupees(min)}–${rupees(max).replace('₹', '')}`

  return `${amount} ${unit}`.trim()
}

export function payBadge(listing) {
  if (listing?.budgetType === 'unpaid') return 'Unpaid'
  if (listing?.budgetType === 'negotiable') return 'Negotiable'
  if (listing?.budgetType === 'hourly') return 'Hourly'
  return 'Paid'
}

export function averageRating(reviews = []) {
  if (!reviews.length) return 0
  return reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
}

export function timeAgo(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : null
  if (!date) return ''

  const seconds = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000))
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}