import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parsePortfolio,
  validateApplication,
  validateListing,
  validatePortfolio,
  validateProfile,
} from '../src/shared/validation.js'

const validService = {
  title: 'React website builder',
  description: 'I build responsive websites for small teams and local businesses.',
  category: 'Technology',
  subcategory: 'React developer',
  district: 'Srinagar',
  town: 'Rajbagh',
  availability: 'remote',
  payType: '/project',
  payMin: '0',
  payMax: '25000',
  portfolioText: 'Portfolio | https://example.com/work',
}

const validGig = {
  budgetType: 'fixed',
  duration: '',
  ...validService,
  title: 'Need a photographer tomorrow',
  category: 'Video & Photography',
  subcategory: 'Event photographer',
  availability: 'onsite',
  gigType: 'one-day',
  deadline: '2030-01-15',
}

test('accepts a valid service listing', () => {
  assert.equal(validateListing(validService, 'skill'), '')
})

test('accepts a valid one-day gig', () => {
  assert.equal(validateListing(validGig, 'job'), '')
})

test('requires district, town and a matching subcategory', () => {
  assert.match(validateListing({ ...validGig, district: 'Atlantis' }), /district/i)
  assert.match(validateListing({ ...validGig, town: 'Nowhere' }), /town/i)
  assert.match(validateListing({ ...validGig, subcategory: 'React developer' }), /kind of work/i)
})

test('remote gigs do not need a town', () => {
  assert.equal(validateListing({ ...validGig, district: 'Remote / Anywhere', town: '' }), '')
})

test('gig type is required for jobs but not services', () => {
  assert.match(validateListing({ ...validGig, gigType: '' }, 'job'), /type of gig/i)
  assert.equal(validateListing({ ...validService, gigType: '' }, 'skill'), '')
})

test('rejects unsafe portfolio URL schemes and embedded credentials', () => {
  assert.match(validatePortfolio('javascript:alert(1)'), /HTTPS/)
  assert.match(validatePortfolio('http://example.com'), /HTTPS/)
  assert.match(validatePortfolio('https://user:pass@example.com'), /HTTPS/)
})

test('limits portfolio links to five and validates URL length', () => {
  assert.match(validatePortfolio(Array(6).fill('https://example.com').join('\n')), /5/)
  assert.match(validatePortfolio(`https://example.com/${'x'.repeat(2050)}`), /2048/)
})

test('parses optional portfolio labels without accepting raw HTML', () => {
  assert.deepEqual(parsePortfolio('My work | https://example.com/work'), [
    { label: 'My work', url: 'https://example.com/work' },
  ])
})

test('validates applications', () => {
  assert.equal(validateApplication({ proposal: 'I have shot 40 weddings in Srinagar.', expectedPrice: '5000' }), '')
  assert.match(validateApplication({ proposal: 'short', expectedPrice: '5000' }), /proposal/i)
  assert.match(validateApplication({ proposal: 'I have shot 40 weddings in Srinagar.', expectedPrice: '' }), /price/i)
})

test('validates profiles', () => {
  const profile = {
    name: 'Zubair Ahmad', headline: 'Photographer', bio: '', profileType: 'individual',
    district: 'Jammu', town: 'Jammu City', availabilityStatus: 'available',
    accountFocus: 'both', workMode: 'onsite', skillsText: 'photo, editing', portfolioText: '',
  }
  assert.equal(validateProfile(profile), '')
  assert.match(validateProfile({ ...profile, profileType: 'business', businessName: '' }), /business name/i)
})