import test from 'node:test'
import assert from 'node:assert/strict'
import { matches } from '../src/lib/firebase/query.ts'
import { sameOrigin } from '../src/lib/firebase/origin.ts'
const req = (h) => new Request('http://x', { headers: h })
test('origin', () => {
  assert.equal(sameOrigin(req({ origin: 'https://a.test', host: 'a.test' })), true)
  assert.equal(sameOrigin(req({ origin: 'https://evil.test', host: 'a.test' })), false)
  assert.equal(sameOrigin(req({ host: 'a.test' })), false)
})
test('filters', () => {
  const d = { fullName: 'Test Name', paymentStatus: 'pending' }
  assert.equal(matches(d, { and: [{ fullName: { contains: 'test' } }, { paymentStatus: { equals: 'pending' } }] }), true)
  assert.equal(matches(d, { paymentStatus: { equals: 'successful' } }), false)
  assert.throws(() => matches(d, { fullName: { like: 'x' } }))
})

import { assertApprovedAdmin, APPROVED_ADMIN } from '../scripts/admin-guard.mjs'
test('admin provisioning guard', () => {
  assert.doesNotThrow(() => assertApprovedAdmin({ email: APPROVED_ADMIN, emailVerified: true }))
  assert.throws(() => assertApprovedAdmin({ email: 'other@example.test', emailVerified: true }))
  assert.throws(() => assertApprovedAdmin({ email: APPROVED_ADMIN, emailVerified: false }))
})
