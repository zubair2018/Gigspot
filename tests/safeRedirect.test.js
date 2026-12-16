import test from 'node:test'
import assert from 'node:assert/strict'
import { safeReturnPath } from '../src/shared/safeRedirect.js'

const origin = 'https://gigspot.in'
const safe = value => safeReturnPath(value, { fallback: '/FALLBACK', origin })

test('normal pages on this site are kept (with their query and hash)', () => {
  assert.equal(safe('/dashboard'), '/dashboard')
  assert.equal(safe('/job/abc123'), '/job/abc123')
  assert.equal(safe('/explore?tab=talent&q=photo'), '/explore?tab=talent&q=photo')
  assert.equal(safe('/help#faq'), '/help#faq')
  assert.equal(safe('/'), '/')
})

test('other websites, in every disguise, are refused', () => {
  const attacks = [
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    '/\n/evil.com',
    '/\r/evil.com',
    '/.//evil.com',
    '/..//evil.com',
    '/a/..//evil.com',
    '/./\\evil.com',
    'https://evil.com',
    'http://evil.com/path',
    'javascript:alert(1)',
    'evil.com',
    '',
    null,
    undefined,
    42,
  ]
  for (const attack of attacks) assert.equal(safe(attack), '/FALLBACK', JSON.stringify(attack))
})

test('sign-in pages are never a return target (no loops)', () => {
  for (const page of ['/signin', '/signup', '/forgot-password', '/verify-email', '/signin?returnTo=/x']) {
    assert.equal(safe(page), '/FALLBACK', page)
  }
})

test('absurdly long values are refused', () => {
  assert.equal(safe(`/${'a'.repeat(600)}`), '/FALLBACK')
})