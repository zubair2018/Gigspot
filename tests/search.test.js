import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesListingSearch, matchesProfileSearch, sortListings } from '../src/shared/search.js'

const listing = {
  title: 'Build a React website',
  description: 'Responsive storefront for local business',
  location: 'Rajbagh, Srinagar',
  district: 'Srinagar',
  category: 'Technology',
  subcategory: 'React developer',
  gigType: 'freelance',
  availability: 'remote',
  payMin: 100,
  payMax: 500,
  tags: ['frontend', 'React'],
}

test('matches all query words plus category and district', () => {
  assert.equal(matchesListingSearch(listing, { query: '  REACT   storefront ', category: 'Technology', district: 'Srinagar' }), true)
  assert.equal(matchesListingSearch(listing, { query: 'react designer' }), false)
  assert.equal(matchesListingSearch(listing, { category: 'Events' }), false)
})

test('legacy category names still match their new category', () => {
  assert.equal(matchesListingSearch({ ...listing, category: 'Tech' }, { category: 'Technology' }), true)
})

test('remote listings can be included in a district search', () => {
  assert.equal(matchesListingSearch(listing, { district: 'Jammu' }), false)
  assert.equal(matchesListingSearch(listing, { district: 'Jammu', includeRemote: true }), true)
})

test('filters by gig type, budget and urgency', () => {
  assert.equal(matchesListingSearch(listing, { gigType: 'one-day' }), false)
  assert.equal(matchesListingSearch(listing, { budgetMax: 50 }), false)
  assert.equal(matchesListingSearch(listing, { budgetMax: 5000 }), true)
  assert.equal(matchesListingSearch(listing, { urgentOnly: true }), false)
})

test('sorts listings by minimum and maximum price', () => {
  const listings = [{ payMin: 500, payMax: 900 }, { payMin: 100, payMax: 400 }]
  assert.deepEqual(sortListings(listings, 'price-low'), [listings[1], listings[0]])
  assert.deepEqual(sortListings(listings, 'price-high'), [listings[0], listings[1]])
})

test('urgent sort puts urgent gigs first', () => {
  const items = [{ id: 'a' }, { id: 'b', urgent: true }]
  assert.equal(sortListings(items, 'urgent')[0].id, 'b')
})

test('searches talent profiles', () => {
  const profile = { name: 'Aisha', headline: 'Wedding photographer', district: 'Anantnag', skills: ['photography'], availabilityStatus: 'available' }
  assert.equal(matchesProfileSearch(profile, { query: 'photographer', district: 'Anantnag' }), true)
  assert.equal(matchesProfileSearch(profile, { availability: 'busy' }), false)
})