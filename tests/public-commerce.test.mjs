import assert from 'node:assert/strict'
import test from 'node:test'
import { publicOffers, validCartId, needsInquiry, guestMessage, inquiryMessage } from '../app/utils/publicCommerce.ts'

const day = '2026-12-24'
const example = { id: 1, title: 'Fixture', description: 'Test', is_active: true, valid_until: day }

// ensure publication is explicit and the final valid day is inclusive
test('empty, inactive, expired and unverified offers stay hidden', () => {
  assert.deepEqual(publicOffers([], day), [])
  const approved = { ...example, is_verified: true }
  assert.deepEqual(publicOffers([example, { ...approved, is_active: false },
    { ...approved, valid_until: '2026-12-23' }, { ...approved, valid_until: 'invalid' }], day), [])
  assert.equal(publicOffers([approved], day).length, 1)
})

// keep real menu and room ids without coercing promotional strings
test('saved mixed selections survive invalid promotional ids', () => {
  const valid = [{ itemType: 'food', id: 2 }, { itemType: 'stay', id: 'stay-7' }]
  const invalid = ['offer-2', '0', '-1', '3.5', '1e2', 'NaN', ''].map(id => ({ itemType: 'food', id }))
  assert.deepEqual([...valid, ...invalid, { id: 'offer-42' }].filter(validCartId), valid)
})

// preserve real availability errors while masking internal review details
test('inventory review is distinct from sellout', () => {
  assert.ok(needsInquiry('unreconciled') && needsInquiry('inventory_review'))
  assert.equal(needsInquiry('unavailable'), false)
  assert.equal(guestMessage('Fixture: Inventory is awaiting reconciliation.'), inquiryMessage)
  assert.equal(guestMessage('Overlapping bookings require inventory review.'), inquiryMessage)
  assert.equal(guestMessage('Check dates'), 'Check dates')
})
