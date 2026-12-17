import { clean, isEmail, passwordError, readJSON } from '@/lib/account-validation'
import { ADMIN_EMAIL } from '@/lib/admin-config'
import { sameOrigin, signUp } from '@/lib/firebase/auth-server'

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  const input = await readJSON(request)
  const name = clean(input?.name)
  const email = clean(input?.email).toLowerCase()
  const password = input?.password

  if (name.length < 2 || name.length > 120) return Response.json({ error: 'Enter your full name.' }, { status: 400 })
  if (!isEmail(email)) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 })
  if (email === ADMIN_EMAIL) return Response.json({ error: 'That email cannot be used for a public account.' }, { status: 400 })
  const weak = passwordError(password)
  if (weak) return Response.json({ error: weak }, { status: 400 })

  try {
    await signUp(name, email, password as string)
    return Response.json({ ok: true, redirect: '/account' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ error: 'We could not create that account. Try signing in if you already have one.' }, { status: 400 })
  }
}
