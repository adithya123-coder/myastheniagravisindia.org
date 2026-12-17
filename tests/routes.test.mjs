// Starts `next dev` against emulators and calls the real routes. Run through `firebase emulators:exec`.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { generateKeyPairSync } from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, 'Refusing to run without the Auth emulator')
const projectId = 'demo-steady', base = 'http://localhost:3123', admin = 'myastheniagravisindia@gmail.com'
const firestore = process.env.FIRESTORE_EMULATOR_HOST ? false : 'Firestore emulator not running'
const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' })
initializeApp({ projectId })
let server
before(async () => {
  server = spawn('node_modules/.bin/next', ['dev', '-p', '3123'], { detached: true, stdio: 'ignore', env: { ...process.env,
    NEXT_PUBLIC_FIREBASE_API_KEY: 'emulator', GCLOUD_PROJECT: projectId,
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: projectId, client_email: `t@${projectId}.iam.gserviceaccount.com`, private_key: privateKey }) } })
  for (let i = 0; i < 60; i++) { try { await fetch(base + '/api/payments/verify', { method: 'POST' }); return } catch { await new Promise((r) => setTimeout(r, 1000)) } }
  throw new Error('Server did not start')
})
after(() => process.kill(-server.pid))

const post = (path, body, cookie, origin = base) => fetch(base + path, { method: 'POST', body: JSON.stringify(body ?? {}), headers: { 'Content-Type': 'application/json', Origin: origin, ...(cookie && { Cookie: cookie }) } })
const get = (path, cookie) => fetch(base + path, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} })
async function account(email, claims) {
  const auth = getAuth()
  const user = await auth.getUserByEmail(email).catch(() => auth.createUser({ email, password: 'test-pass-123', emailVerified: true }))
  if (claims) await auth.setCustomUserClaims(user.uid, claims)
  const res = await post('/api/account/login', { email, password: 'test-pass-123' })
  assert.equal(res.status, 200)
  return { uid: user.uid, body: await res.json(), cookie: res.headers.getSetCookie().find((c) => c.startsWith('__session=')).split(';')[0] }
}
const EXPORT = '/api/admin/registrations/export?sensitive=yes&confirm=yes'

test('payment endpoints return 503', async () => {
  for (const p of ['verify', 'webhook']) assert.equal((await post(`/api/payments/${p}`)).status, 503)
})
test('cross-origin writes are refused', async () => {
  assert.equal((await post('/api/account/login', {}, null, 'https://evil.test')).status, 403)
})
test('admin authorization and logout', async () => {
  assert.equal((await get(EXPORT)).status, 401)
  const other = await account('other@example.test', { admin: true })
  assert.equal(other.body.redirect, '/account')
  assert.equal((await get(EXPORT, other.cookie)).status, 401)
  const boss = await account(admin, { admin: true })
  assert.equal(boss.body.redirect, '/admin-dashboard')
  await new Promise((r) => setTimeout(r, 1100))
  assert.equal((await post('/api/admin/logout', {}, boss.cookie)).status, 200)
  assert.equal((await get(EXPORT, boss.cookie)).status, 401)
})
test('registration ownership, WhatsApp consent and private medical records', { skip: firestore }, async () => {
  const a = await account('a@example.test'), b = await account('b@example.test')
  const ref = getFirestore().doc('registrations/test-a')
  await ref.set({ customerUid: a.uid, registrationCode: 'emulator-registration-a', whatsappConsent: false, createdAt: new Date() })
  await ref.collection('private').doc('medical').set({ emergencySymptoms: 'none' })

  const consent = (cookie) => post('/api/account/whatsapp-consent', { registrationCode: 'emulator-registration-a', consent: true }, cookie)
  assert.equal((await consent(b.cookie)).status, 404)
  assert.equal((await consent(a.cookie)).status, 200)
  assert.equal((await ref.get()).get('whatsappConsent'), true)

  assert.equal((await get(EXPORT, a.cookie)).status, 401)
  assert.equal((await get(EXPORT, (await account(admin, { admin: true })).cookie)).status, 200)
})

test('registration completes without payment and stores medical consent privately', { skip: firestore }, async () => {
  const c = await account('reg@example.test')
  const spoof = await post('/api/register', { fullName: 'EMULATOR ONLY', mobile: '9876543210', email: 'someone-else@example.test', city: 'Emulator', selectedPackage: '', emergencySymptoms: 'none', medicalClearance: true, privacyConsent: true }, c.cookie)
  assert.equal(spoof.status, 400)

  const res = await post('/api/register', { fullName: 'EMULATOR ONLY', mobile: '9876543210', email: 'reg@example.test', city: 'Emulator', selectedPackage: '', emergencySymptoms: 'none', medicalClearance: true, privacyConsent: true }, c.cookie)
  assert.equal(res.status, 200)
  const docs = (await getFirestore().collection('registrations').where('customerUid', '==', c.uid).get()).docs
  assert.equal(docs.length, 1)
  assert.equal(docs[0].get('email'), 'reg@example.test')
  assert.equal(docs[0].get('paymentStatus'), 'not_required')
  assert.equal(docs[0].get('registrationStatus'), 'completed')
  const medical = await docs[0].ref.collection('private').doc('medical').get()
  assert.equal(medical.get('medicalClearance'), true)
  assert.equal(medical.get('emergencySymptoms'), 'none')
  assert.equal(medical.get('privacyConsent'), true)
})
