import test from 'node:test'
import assert from 'node:assert/strict'
import { chatPreview, endOfToday, isAvailableToday, isChatUnread, otherParticipant } from '../src/shared/chat.js'
import { FEE_SCAM_PHRASES, looksLikeFeeScam } from '../src/shared/safety.js'
import { validateListing } from '../src/shared/validation.js'
import { emptyListingForm } from '../src/shared/listingForm.js'

const ts = ms => ({ toMillis: () => ms })

const chat = {
  participants: ['me', 'you'],
  participantNames: { me: 'Me', you: 'Aaliya' },
  entityTitle: 'Wedding photographer',
  lastMessage: 'See you at 5',
  lastMessageSender: 'you',
  lastMessageAt: ts(2000),
  lastRead: { me: ts(1000), you: ts(2000) },
}

test('a conversation is unread until its recipient opens it', () => {
  assert.equal(isChatUnread(chat, 'me'), true)
  assert.equal(isChatUnread({ ...chat, lastRead: { me: ts(2000) } }, 'me'), false)
  assert.equal(isChatUnread({ ...chat, lastRead: {} }, 'me'), true)
})

test('your own messages and empty or old chats are never unread', () => {
  assert.equal(isChatUnread(chat, 'you'), false)
  assert.equal(isChatUnread({ ...chat, lastMessage: '' }, 'me'), false)
  assert.equal(isChatUnread({ ...chat, lastMessageSender: undefined }, 'me'), false)
  assert.equal(isChatUnread(null, 'me'), false)
})

test('other participant and preview text', () => {
  assert.deepEqual(otherParticipant(chat, 'me'), { uid: 'you', name: 'Aaliya' })
  assert.equal(chatPreview(chat, 'me'), 'See you at 5')
  assert.equal(chatPreview(chat, 'you'), 'You: See you at 5')
  assert.match(chatPreview({ entityTitle: 'Logo design' }, 'me'), /Logo design/)
})

test('available today expires by itself', () => {
  assert.equal(isAvailableToday({ availableUntil: ts(Date.now() + 60_000) }), true)
  assert.equal(isAvailableToday({ availableUntil: ts(Date.now() - 60_000) }), false)
  assert.equal(isAvailableToday({}), false)
  assert.ok(endOfToday().getTime() > Date.now() - 1)
})

test('gigs asking workers for fees are blocked automatically', () => {
  assert.equal(looksLikeFeeScam('Pay a Registration Fee of ₹500 to start'), true)
  assert.equal(looksLikeFeeScam('Need a photographer for a wedding in Srinagar'), false)
  assert.ok(FEE_SCAM_PHRASES.length >= 8)

  const form = {
    ...emptyListingForm('job'),
    title: 'Data entry work from home',
    description: 'Easy work, but a refundable deposit is needed before you begin.',
    category: 'Business Support',
    subcategory: 'Data entry',
    district: 'Srinagar',
    town: 'Lal Chowk',
    gigType: 'part-time',
    availability: 'remote',
    budgetType: 'fixed',
    payMin: '5000',
    payMax: '9000',
    payType: '/month',
  }
  assert.match(validateListing(form, 'job'), /fee or deposit/i)
  assert.equal(validateListing({ ...form, description: 'Easy data entry work, paid every Friday by UPI.' }, 'job'), '')
})