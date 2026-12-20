import { readJSON } from '@/lib/account-validation'
import {
  isAdminToken,
  sameOrigin,
  signInWithGoogleIdToken,
} from '@/lib/firebase/auth-server'

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json(
      { error: 'Forbidden.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  const input = await readJSON(request)
  const idToken = typeof input?.idToken === 'string' ? input.idToken : ''

  if (!idToken || idToken.length > 12_000) {
    return Response.json(
      { error: 'A valid Google sign-in token is required.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  try {
    const token = await signInWithGoogleIdToken(idToken)
    const administrator = isAdminToken(token)

    return Response.json(
      {
        ok: true,
        redirect: administrator ? '/admin-dashboard' : '/account',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : error instanceof Error
          ? error.name
          : 'UNKNOWN'

    console.error(`[GOOGLE_SIGN_IN_FAILURE] ${code}`)

    return Response.json(
      { error: 'Google sign-in could not be verified. Please try again.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}