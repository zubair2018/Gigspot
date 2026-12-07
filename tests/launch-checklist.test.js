import test from 'node:test'
import assert from 'node:assert/strict'
import { SITE, missingSiteInfo } from '../src/shared/siteInfo.js'

// LAUNCH GATE: this fails until you fill in your real details in src/shared/siteInfo.js.
// The legal pages (and Indian IT-Rules compliance) need a named operator, address and grievance contact.
test('legal contact details are filled in before launch', () => {
  const missing = missingSiteInfo(SITE)
  assert.deepEqual(missing, [], `Fill these in src/shared/siteInfo.js: ${missing.join(', ')}`)
})

test('public brand is gigspot.in', () => {
  assert.equal(SITE.brand, 'gigspot.in')
})

test('missingSiteInfo reports empty required fields', () => {
  assert.ok(missingSiteInfo({ ...SITE, supportEmail: '  ' }).includes('supportEmail'))
  assert.deepEqual(
    missingSiteInfo({
      ...SITE,
      operatorName: 'Zubair Ahmad Mir',
      address: 'Srinagar',
      supportEmail: 'support@gigspot.in',
      grievanceOfficerName: 'Not Available',
      grievanceOfficerEmail: 'gignest85@gmail.com',
    }),
    [],
  )
})