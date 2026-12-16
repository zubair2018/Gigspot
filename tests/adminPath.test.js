import test from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN_PATH } from '../src/shared/adminPath.js'

test('the admin path is a safe single segment that is not the obvious one', () => {
  assert.match(ADMIN_PATH, /^\/[A-Za-z0-9_-]{4,60}$/)
  assert.notEqual(ADMIN_PATH, '/admin')
  assert.ok(!ADMIN_PATH.includes('..'))
})