import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_META, NOT_FOUND_META, getRouteMeta } from '../src/shared/routeMeta.js'
import { ADMIN_PATH } from '../src/shared/adminPath.js'

test('public pages get their own title and are indexable', () => {
  assert.equal(getRouteMeta('/'), DEFAULT_META)
  const explore = getRouteMeta('/explore')
  assert.match(explore.title, /Explore/)
  assert.ok(explore.description.length > 30)
  assert.equal(explore.noindex, false)
  assert.equal(getRouteMeta('/job/abc123').noindex, false)
  assert.equal(getRouteMeta('/u/someone').noindex, false)
})

test('private pages are hidden from search engines', () => {
  for (const path of [ADMIN_PATH, `${ADMIN_PATH}/x`, '/dashboard', '/messages', '/chat/abc', '/notifications', '/profile', '/post', '/post-job', '/edit/abc', '/gig/abc/applicants', '/saved', '/verify-email']) {
    assert.equal(getRouteMeta(path).noindex, true, path)
  }
})

test('unknown addresses are a 404 and also noindex; trailing slashes are ignored', () => {
  assert.equal(getRouteMeta('/no-such-page'), NOT_FOUND_META)
  assert.equal(getRouteMeta('/jobs-extra'), NOT_FOUND_META)
  assert.equal(getRouteMeta('/explore/').title, getRouteMeta('/explore').title)
})

test('the old /admin address no longer exists', () => {
  assert.notEqual(ADMIN_PATH, '/admin')
  assert.equal(getRouteMeta('/admin'), NOT_FOUND_META)
})