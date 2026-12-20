
import 'server-only'

import { cookies } from 'next/headers'
import { FieldValue } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from './admin'
import { createSession, getSession, SESSION_COOKIE } from './session'
import { ADMIN_EMAIL } from '@/lib/admin-config'

export { sameOrigin } from './origin'

/** Return a safe diagnostic code without exposing credentials or customer data. */
function safeErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code)

    if (/^[A-Za-z0-9_./-]{1,100}$/.test(code)) {
      return code
    }
  }

  return error instanceof Error ? error.name : 'UNKNOWN'
}

async function identity<T extends Record<string, unknown>>(
  method: string,
  body: object
): Promise<T> {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY

  if (!emulator && !key) {
    throw new Error('NEXT_PUBLIC_FIREBASE_API_KEY is not configured.')
  }

  const base = emulator
    ? `http://${emulator}/identitytoolkit.googleapis.com`
    : 'https://identitytoolkit.googleapis.com'

  const response = await fetch(
    `${base}/v1/accounts:${method}?key=${encodeURIComponent(key ?? 'emulator')}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    }
  )

  if (!response.ok) {
    let firebaseCode = `HTTP_${response.status}`

    try {
      const payload = await response.json() as {
        error?: { message?: string }
      }

      const match = payload.error?.message?.match(/^[A-Z0-9_]+/)
      if (match) firebaseCode = match[0]
    } catch {
      // Retain the HTTP status if Firebase did not return valid JSON.
    }

    const error = new Error(
      `Firebase Authentication request failed (${firebaseCode}).`
    ) as Error & { code: string }

    error.code = firebaseCode
    throw error
  }

  return response.json() as Promise<T>
}

type IdentityToken = {
  idToken?: string
  localId?: string
  displayName?: string
}

/**
 * Identify the administrator using the authenticated Firebase email.
 * The Firebase ID token/session must still be verified by the Admin SDK.
 */
export const isAdminToken = (token: {
  email?: string | null
}) =>
  typeof token.email === 'string' &&
  token.email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()

/** Verify credentials with Firebase Auth and create an HTTP-only session. */
export async function signIn(email: string, password: string) {
  const result = await identity<IdentityToken>('signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  })

  if (!result.idToken || !result.localId) {
    throw new Error('Authentication failed.')
  }

  await createSession(result.idToken)

  try {
    const claims = await adminAuth().verifyIdToken(result.idToken, true)
    const profile = adminDb().collection('users').doc(result.localId)

    await profile.set({
      email: claims.email ?? email,
      emailLower: (claims.email ?? email).toLowerCase(),
      ...(typeof result.displayName === 'string' && result.displayName
        ? { name: result.displayName }
        : {}),
      lastLoginAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })

    return claims
  } catch (error) {
    ;(await cookies()).delete(SESSION_COOKIE)
    throw error
  }
}

/** Verify a Google Firebase ID token, create the normal HTTP-only session,
 * and create or update the corresponding Firestore user profile.
 */
export async function signInWithGoogleIdToken(idToken: string) {
  if (typeof idToken !== 'string' || idToken.length < 100 || idToken.length > 12_000) {
    throw new Error('Invalid Google sign-in token.')
  }

  const claims = await adminAuth().verifyIdToken(idToken, true)
  const firebaseInfo = claims.firebase as { sign_in_provider?: string } | undefined

  if (
    firebaseInfo?.sign_in_provider !== 'google.com' ||
    claims.email_verified !== true ||
    typeof claims.email !== 'string' ||
    !claims.email.trim()
  ) {
    throw new Error('A verified Google account is required.')
  }

  await createSession(idToken)

  try {
    const email = claims.email.trim()
    const profileRef = adminDb().collection('users').doc(claims.uid)
    const existingProfile = await profileRef.get()
    const existingData = existingProfile.data() ?? {}

    const profileData: Record<string, unknown> = {
      email,
      emailLower: email.toLowerCase(),
      lastLoginAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }

    if (!existingProfile.exists) {
      Object.assign(profileData, {
        legacyPayloadId: null,
        mobile: null,
        city: null,
        createdAt: FieldValue.serverTimestamp(),
      })
    }

    if (
      !existingData.name &&
      typeof claims.name === 'string' &&
      claims.name.trim()
    ) {
      profileData.name = claims.name.trim()
    }

    await profileRef.set(profileData, { merge: true })

    return claims
  } catch (error) {
    ;(await cookies()).delete(SESSION_COOKIE)
    throw error
  }
}
/** Public signup cannot grant roles or set administrator claims. */
export async function signUp(
  name: string,
  email: string,
  password: string
) {
  let uid: string | null = null
  let stage = 'firebase_auth_create_user'

  try {
    const user = await adminAuth().createUser({
      email,
      password,
      displayName: name,
    })

    uid = user.uid

    stage = 'firestore_profile_create'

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

    stage = 'firebase_identity_signin_and_session'

    await signIn(email, password)

  } catch (error) {
    console.error('[FIREBASE_SIGNUP_FAILURE]', {
      stage,
      errorCode: safeErrorCode(error),
      accountCreated: Boolean(uid),
    })

    if (uid) {
      await adminDb()
        .collection('users')
        .doc(uid)
        .delete()
        .catch((cleanupError) => {
          console.error('[FIREBASE_SIGNUP_CLEANUP_FAILURE]', {
            stage: 'firestore_profile_delete',
            errorCode: safeErrorCode(cleanupError),
          })
        })

      await adminAuth()
        .deleteUser(uid)
        .catch((cleanupError) => {
          console.error('[FIREBASE_SIGNUP_CLEANUP_FAILURE]', {
            stage: 'firebase_auth_delete',
            errorCode: safeErrorCode(cleanupError),
          })
        })
    }

    throw error
  }
}

export async function sendReset(email: string) {
  return identity<Record<string, unknown>>('sendOobCode', {
    requestType: 'PASSWORD_RESET',
    email,
  })
}

export async function resetPassword(
  oobCode: string,
  newPassword: string
) {
  if (!oobCode || oobCode.length > 4096) {
    throw new Error('Invalid reset code.')
  }

  const result = await identity<{ localId?: string }>(
    'resetPassword',
    { oobCode, newPassword }
  )

  if (result.localId) {
    await adminAuth().revokeRefreshTokens(result.localId)
  }

  return result
}

/** Revoke refresh tokens and clear the browser session cookie. */
export async function signOut() {
  const session = await getSession()

  try {
    if (session) {
      await adminAuth().revokeRefreshTokens(session.uid)
    }
  } finally {
    ;(await cookies()).delete(SESSION_COOKIE)
  }
}

export async function currentUser() {
  const session = await getSession()

  if (!session?.email) return null

  const profile = await adminDb()
    .collection('users')
    .doc(session.uid)
    .get()
    .catch(() => null)

  const profileData = profile?.data()

  const name =
    (session.name as string | undefined) ??
    (profileData?.name as string | undefined) ??
    null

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
export async function updateOwnProfile(
  uid: string,
  input: { name?: string; mobile?: string; city?: string }
) {
  const user = await currentUser()

  if (!user || user.id !== uid || user.role === 'admin') {
    throw new Error('Forbidden')
  }

  const ref = adminDb().collection('users').doc(uid)
  const snapshot = await ref.get()

  if (!snapshot.exists) throw new Error('Profile not found')

  const current = snapshot.data() ?? {}

  const data: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
  }

  if (!current.name && input.name) data.name = input.name
  if (!current.mobile && input.mobile) data.mobile = input.mobile
  if (!current.city && input.city) data.city = input.city

  if (Object.keys(data).length > 1) {
    await ref.update(data)
  }
}

export async function myProfile() {
  const user = await currentUser()

  if (!user) return null

  return (
    await adminDb().collection('users').doc(user.id).get()
  ).data() ?? null
}
