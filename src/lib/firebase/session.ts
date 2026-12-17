import 'server-only'

import { cookies } from 'next/headers'
import type { DecodedIdToken } from 'firebase-admin/auth'
import { adminAuth } from './admin'

export const SESSION_COOKIE = '__session'
// Keep the browser session short-lived; revoked tokens are checked on every server verification.
export const SESSION_MAX_AGE_SECONDS = 5 * 24 * 60 * 60

export async function createSession(idToken: string) {
  const { auth_time } = await adminAuth().verifyIdToken(idToken, true)
  if (Date.now() / 1000 - auth_time > 300) throw new Error('Recent sign-in required.')
  const value = await adminAuth().createSessionCookie(idToken, {
    expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
  })
  ;(await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export async function getSession(): Promise<DecodedIdToken | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value
  if (!value) return null
  try {
    return await adminAuth().verifySessionCookie(value, true)
  } catch {
    return null
  }
}

export async function clearSession() {
  ;(await cookies()).delete(SESSION_COOKIE)
}
