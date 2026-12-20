import { clean, readJSON } from '@/lib/account-validation'
import { ADMIN_EMAIL } from '@/lib/admin-config'
import { isAdminToken, sameOrigin, signIn } from '@/lib/firebase/auth-server'

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const input = await readJSON(request)
  const email = clean(input?.email).toLowerCase()
  const password = typeof input?.password === 'string' ? input.password : ''

  if (!email || !password) {
    return Response.json(
      { error: 'Enter your administrator email and password.' },
      { status: 400 }
    )
  }

  if (email !== ADMIN_EMAIL.trim().toLowerCase()) {
    return Response.json(
      { error: 'Administrator access denied.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  try {
    const token = await signIn(email, password)

    if (!isAdminToken(token)) {
      return Response.json(
        { error: 'Administrator access denied.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return Response.json(
      { ok: true, redirect: '/admin-dashboard' },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    const errorCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : error instanceof Error
          ? error.name
          : 'UNKNOWN'

    console.error(`[ADMIN_LOGIN_FAILURE] errorCode=${errorCode}`)

    const credentialErrors = [
      'INVALID_PASSWORD',
      'EMAIL_NOT_FOUND',
      'INVALID_LOGIN_CREDENTIALS',
      'auth/invalid-password',
      'auth/invalid-credential',
      'auth/user-not-found',
      'auth/user-disabled',
    ]

    const isCredentialError = credentialErrors.includes(errorCode)

    return Response.json(
      {
        error: isCredentialError
          ? 'Incorrect administrator email or password.'
          : 'Administrator sign-in is temporarily unavailable. Check the server terminal.',
      },
      {
        status: isCredentialError ? 401 : 500,
        headers: { 'Cache-Control': 'no-store' },
      }
    )
  }
}