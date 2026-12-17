// Exercises Firebase Auth behaviour the app relies on (not the Next.js routes). Emulator only.
import test from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
const host = process.env.FIREBASE_AUTH_EMULATOR_HOST
assert.ok(host, 'Refusing to run without the Auth emulator')
initializeApp({ projectId: 'demo-steady' })
const call = async (m, body) => (await fetch(`http://${host}/identitytoolkit.googleapis.com/v1/accounts:${m}?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()
test('signup, session, logout revocation, password reset', async () => {
  const email = `t${Date.now()}@example.test`, auth = getAuth()
  const { uid } = await auth.createUser({ email, password: 'first-pass-1' })
  const login = (password) => call('signInWithPassword', { email, password, returnSecureToken: true })
  const cookie = await auth.createSessionCookie((await login('first-pass-1')).idToken, { expiresIn: 3600000 })
  assert.equal((await auth.verifySessionCookie(cookie, true)).uid, uid)
  await new Promise((r) => setTimeout(r, 1100))
  await auth.revokeRefreshTokens(uid)
  await assert.rejects(auth.verifySessionCookie(cookie, true))
  const { oobCode } = await call('sendOobCode', { requestType: 'PASSWORD_RESET', email, returnOobLink: false }).then(async () =>
    (await (await fetch(`http://${host}/emulator/v1/projects/demo-steady/oobCodes`)).json()).oobCodes.at(-1))
  await call('resetPassword', { oobCode, newPassword: 'second-pass-2' })
  assert.ok((await login('second-pass-2')).idToken)
  assert.ok((await login('first-pass-1')).error)
})
