import test from 'node:test'
import assert from 'node:assert/strict'
import { profileCompleteness, strengthLabel } from '../src/shared/profile.js'
import { PROFILE_TYPES } from '../src/shared/constants.js'

test('an empty profile scores zero and lists what to add', () => {
  const { percent, missing } = profileCompleteness({})
  assert.equal(percent, 0)
  assert.equal(missing.length, 7)
})

test('a full profile scores 100 with nothing missing', () => {
  const full = {
    name: 'Aaliya Khan',
    hasPhoto: true,
    headline: 'Wedding photographer · Srinagar',
    bio: 'I shoot weddings and events across the valley with a small team and fast delivery.',
    district: 'Srinagar',
    skills: ['Photography', 'Editing', 'Lightroom'],
    portfolio: [{ label: 'Instagram', url: 'https://instagram.com/x' }],
  }
  assert.deepEqual(profileCompleteness(full), { percent: 100, missing: [] })
})

test('partial profiles score in between', () => {
  const { percent, missing } = profileCompleteness({ name: 'Zubair', district: 'Srinagar', skills: ['a', 'b'] })
  assert.equal(percent, 25)
  assert.ok(missing.some(text => /3 skills/.test(text)))
  assert.equal(strengthLabel(100), 'All-star')
  assert.equal(strengthLabel(75), 'Strong')
  assert.equal(strengthLabel(45), 'Good start')
  assert.equal(strengthLabel(5), 'Just getting started')
})

test('the profile type is shown as Freelancer or Business (stored value unchanged)', () => {
  assert.equal(PROFILE_TYPES.individual, 'Freelancer')
  assert.equal(PROFILE_TYPES.business, 'Business')
  assert.deepEqual(Object.keys(PROFILE_TYPES), ['individual', 'business'])
})