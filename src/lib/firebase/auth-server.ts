import 'server-only'

import { cookies } from 'next/headers'
import { FieldValue } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from './admin'
import { createSession, getSession, SESSION_COOKIE } from './session'
import { ADMIN_EMAIL } from '@/lib/admin-config'

export { sameOrigin } from './origin'

async function identity<T extends Record<string, unknown>>(method: string, body: object): Promise<T> {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  if (!emulator && !key) throw new Error('NEXT_PUBLIC_FIREBASE_API_KEY is not configured.')
  const base = emulator
    ? `http://${emulator}/identitytoolkit.googleapis.com`
    : 'https://identitytoolkit.googleapis.com'
  const response = await fetch(`${base}/v1/accounts:${method}?key=${encodeURIComponent(key ?? 'emulator')}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!response.ok) {
    // Do not return Firebase's raw error body: it can reveal account state or implementation details.
    throw new Error('Firebase Authentication request failed.')
  }
  return response.json() as Promise<T>
}

type IdentityToken = { idToken?: string; localId?: string; displayName?: string }

export const isAdminToken = (token: {
  admin?: unknown
  email?: string
  email_verified?: boolean
}) =>
  token.admin === true &&
  token.email_verified === true &&
  token.email?.toLowerCase() === ADMIN_EMAIL

/** Verify credentials with Firebase Auth and exchange the short-lived ID token for an HTTP-only session. */
export async function signIn(email: string, password: string) {
  const result = await identity<IdentityToken>('signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  })
  if (!result.idToken || !result.localId) throw new Error('Authentication failed.')

  await createSession(result.idToken)
  try {
    const claims = await adminAuth().verifyIdToken(result.idToken, true)
    const profile = adminDb().collection('users').doc(result.localId)
    await profile.set({
      email: claims.email ?? email,
      emailLower: (claims.email ?? email).toLowerCase(),
      ...(typeof result.displayName === 'string' && result.displayName ? { name: result.displayName } : {}),
      lastLoginAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
    return claims
  } catch (error) {
    ;(await cookies()).delete(SESSION_COOKIE)
    throw error
  }
}

/** Public signup cannot grant roles or set administrator claims. */
export async function signUp(name: string, email: string, password: string) {
  const user = await adminAuth().createUser({ email, password, displayName: name })
  try {
    const now = FieldValue.serverTimestamp()
    await adminDb().collection('users').doc(user.uid).create({
      legacyPayloadId: null,
      email,
      emailLower: email.toLowerCase(),
      name,
      mobile: null,
      city: null,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    })
    await signIn(email, password)
  } catch (error) {
    // Roll back partially created Auth accounts; never leave an account without its profile.
    await adminAuth().deleteUser(user.uid).catch(() => undefined)
    throw error
  }
}

export async function sendReset(email: string) {
  return identity<Record<string, unknown>>('sendOobCode', {
    requestType: 'PASSWORD_RESET',
    email,
  })
}

export async function resetPassword(oobCode: string, newPassword: string) {
  if (!oobCode || oobCode.length > 4096) throw new Error('Invalid reset code.')
  const result = await identity<{ localId?: string }>('resetPassword', { oobCode, newPassword })
  if (result.localId) await adminAuth().revokeRefreshTokens(result.localId)
  return result
}

/** Revoke refresh tokens and clear this browser's HTTP-only session cookie. */
export async function signOut() {
  const session = await getSession()
  try {
    if (session) await adminAuth().revokeRefreshTokens(session.uid)
  } finally {
    ;(await cookies()).delete(SESSION_COOKIE)
  }
}

export async function currentUser() {
  const session = await getSession()
  if (!session?.email) return null
  const profile = await adminDb().collection('users').doc(session.uid).get().catch(() => null)
  const profileData = profile?.data()
  const name = (session.name as string | undefined) ?? (profileData?.name as string | undefined) ?? null
  return {
    id: session.uid,
    email: session.email,
    name,
    mobile: (profileData?.mobile as string | null | undefined) ?? null,
    city: (profileData?.city as string | null | undefined) ?? null,
    collection: 'users' as const,
    role: isAdminToken(session) ? 'admin' : null,
  }
}

/** Update only the signed-in customer's own missing profile fields. */
export async function updateOwnProfile(uid: string, input: { name?: string; mobile?: string; city?: string }) {
  const user = await currentUser()
  if (!user || user.id !== uid || user.role === 'admin') throw new Error('Forbidden')
  const ref = adminDb().collection('users').doc(uid)
  const snapshot = await ref.get()
  if (!snapshot.exists) throw new Error('Profile not found')
  const current = snapshot.data() ?? {}
  const data: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
  if (!current.name && input.name) data.name = input.name
  if (!current.mobile && input.mobile) data.mobile = input.mobile
  if (!current.city && input.city) data.city = input.city
  if (Object.keys(data).length > 1) await ref.update(data)
}

export async function myProfile() {
  const user = await currentUser()
  if (!user) return null
  return (await adminDb().collection('users').doc(user.id).get()).data() ?? null
}
