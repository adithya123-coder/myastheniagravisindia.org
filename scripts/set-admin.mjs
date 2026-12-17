// Usage: FIREBASE_SERVICE_ACCOUNT='…' node scripts/set-admin.mjs myastheniagravisindia@gmail.com --confirm
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { APPROVED_ADMIN, assertApprovedAdmin } from './admin-guard.mjs'

const [email, flag] = process.argv.slice(2)
const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
if (!rawServiceAccount) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set.')
const serviceAccount = JSON.parse(rawServiceAccount)
if (serviceAccount.project_id !== 'steady-within') throw new Error('The service account must belong to the steady-within Firebase project.')
if (!serviceAccount.client_email || !serviceAccount.private_key) throw new Error('The service account JSON is missing client_email or private_key.')
if (email?.toLowerCase() !== APPROVED_ADMIN || flag !== '--confirm') {
  throw new Error(`Usage: node scripts/set-admin.mjs ${APPROVED_ADMIN} --confirm`)
}
const auth = getAuth(initializeApp({ credential: cert({ projectId: serviceAccount.project_id, clientEmail: serviceAccount.client_email, privateKey: serviceAccount.private_key.replace(/\\n/g, '\n') }) }))
const user = await auth.getUserByEmail(APPROVED_ADMIN)
assertApprovedAdmin(user)
await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true })
await auth.revokeRefreshTokens(user.uid)
console.log('Admin claim set. Sign in again.')
