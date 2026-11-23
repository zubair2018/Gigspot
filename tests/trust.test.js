import test from 'node:test'
import assert from 'node:assert/strict'
import { formatPay, isPaid, averageRating, payBadge } from '../src/shared/format.js'
import { listingPayload, emptyListingForm } from '../src/shared/listingform.js'
import { recommendGigs } from '../src/shared/search.js'
import { validateInvite, validateListing, validateReport, validateReview } from '../src/shared/validation.js'

const gigForm = {
  ...emptyListingForm('job'),
  title: 'Photographer for a wedding',
  description: 'Need a photographer for a one-day wedding event in Srinagar.',
  category: 'Video & Photography',
  subcategory: 'Wedding photographer',
  district: 'Srinagar',
  town: 'Rajbagh',
  gigType: 'one-day',
  availability: 'onsite',
  budgetType: 'fixed',
  payMin: '5000',
  payMax: '8000',
  payType: '/project',
}

test('paid, hourly, negotiable and unpaid gigs are all valid and clearly labelled', () => {
  assert.equal(validateListing(gigForm, 'job'), '')
  assert.equal(validateListing({ ...gigForm, budgetType: 'unpaid', payMin: '', payMax: '' }, 'job'), '')
  assert.equal(validateListing({ ...gigForm, budgetType: 'negotiable', payMin: '', payMax: '' }, 'job'), '')
  assert.match(validateListing({ ...gigForm, budgetType: 'fixed', payMin: '', payMax: '' }, 'job'), /required/i)
  assert.match(validateListing({ ...gigForm, budgetType: 'weekly' }, 'job'), /paid/i)

  assert.equal(formatPay({ budgetType: 'unpaid' }), 'Unpaid')
  assert.equal(formatPay({ budgetType: 'negotiable' }), 'Negotiable')
  assert.match(formatPay({ budgetType: 'hourly', payMin: 200, payMax: 300 }), /\/hour/)
  assert.equal(isPaid({ budgetType: 'unpaid' }), false)
  assert.equal(isPaid({}), true)
  assert.equal(payBadge({ budgetType: 'unpaid' }), 'Unpaid')
})

test('payload zeroes the money fields for unpaid and negotiable gigs', () => {
  const unpaid = listingPayload({ ...gigForm, budgetType: 'unpaid' }, 'job')
  assert.equal(unpaid.payMin, 0)
  assert.equal(unpaid.payMax, 0)
  assert.equal(unpaid.budgetType, 'unpaid')

  const hourly = listingPayload({ ...gigForm, budgetType: 'hourly' }, 'job')
  assert.equal(hourly.payType, '/hour')
})

test('reviews, reports and invitations are validated', () => {
  assert.equal(validateReview({ rating: 5, comment: 'Great' }), '')
  assert.ok(validateReview({ rating: 0 }))
  assert.ok(validateReview({ rating: 6 }))
  assert.ok(validateReview({ rating: 4.5 }))

  assert.equal(validateReport({ reason: 'spam', details: '' }), '')
  assert.ok(validateReport({ reason: '' }))

  assert.equal(validateInvite({ message: 'Can you shoot an event on Friday?' }), '')
  assert.ok(validateInvite({ message: 'hi' }))
})

test('average rating', () => {
  assert.equal(averageRating([]), 0)
  assert.equal(averageRating([{ rating: 5 }, { rating: 3 }]), 4)
})

test('recommendations favour the same district and shared skills', () => {
  const profile = { district: 'Srinagar', skills: ['Photography'], workMode: 'onsite' }
  const gigs = [
    { id: 'a', title: 'Wedding photography', district: 'Srinagar', tags: ['photography'], availability: 'onsite' },
    { id: 'b', title: 'Tax filing help', district: 'Jammu', tags: ['accounts'], availability: 'onsite' },
    { id: 'c', title: 'Product photos', district: 'Baramulla', tags: ['photography'], availability: 'onsite' },
  ]

  const result = recommendGigs(gigs, profile).map(gig => gig.id)
  assert.deepEqual(result, ['a', 'c'])
  assert.deepEqual(recommendGigs(gigs, null), [])
})