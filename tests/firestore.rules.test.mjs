// Firestore security-rules checks using the Emulator REST API. No browser SDK or test package is required.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const projectId = 'demo-steady'
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST
assert.ok(authHost, 'Refusing to run without the Auth emulator')
assert.ok(firestoreHost, 'Refusing to run without the Firestore emulator')
initializeApp({ projectId })
const auth = getAuth()
const db = getFirestore()
const documentUrl = (path) => `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/${path}`

async function tokenFor(email, claims = undefined) {
  const user = await auth.getUserByEmail(email).catch(() => auth.createUser({ email, password: 'test-pass-123', emailVerified: true }))
  if (claims) await auth.setCustomUserClaims(user.uid, claims)
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'test-pass-123', returnSecureToken: true }),
  })
  const body = await response.json()
  assert.ok(response.ok && body.idToken, `Auth emulator login failed for ${email}`)
  return body.idToken
}

const read = (path, token) => fetch(documentUrl(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} })
const write = (path, token, body) => fetch(documentUrl(path), {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body),
})
let ownerToken, otherToken, adminToken

before(async () => {
  await db.doc('registrations/rules-test').set({ customerUid: 'rules-owner' })
  await db.doc('registrations/rules-test/private/medical').set({ medicalClearance: true })
  ownerToken = await tokenFor('rules-owner@example.test')
  otherToken = await tokenFor('rules-other@example.test')
  adminToken = await tokenFor('myastheniagravisindia@gmail.com', { admin: true })
})

after(async () => {
  await db.doc('registrations/rules-test/private/medical').delete().catch(() => undefined)
  await db.doc('registrations/rules-test').delete().catch(() => undefined)
})

test('a participant can read only their own registration', async () => {
  assert.equal((await read('registrations/rules-test', ownerToken)).status, 200)
  assert.notEqual((await read('registrations/rules-test', otherToken)).status, 200)
  assert.notEqual((await read('registrations/rules-test')).status, 200)
})

test('medical records are admin-only and require the approved verified account', async () => {
  assert.notEqual((await read('registrations/rules-test/private/medical', ownerToken)).status, 200)
  assert.equal((await read('registrations/rules-test/private/medical', adminToken)).status, 200)
  const wrongAdmin = await tokenFor('rules-other@example.test', { admin: true })
  assert.notEqual((await read('registrations/rules-test/private/medical', wrongAdmin)).status, 200)
})

test('clients cannot write registration records', async () => {
  const response = await write('registrations/rules-test', ownerToken, { fields: { customerUid: { stringValue: 'rules-owner' }, paymentStatus: { stringValue: 'successful' } } })
  assert.notEqual(response.status, 200)
})
