import { clean, readJSON } from '@/lib/account-validation'
import { sameOrigin, signIn, isAdminToken } from '@/lib/firebase/auth-server'

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  const input = await readJSON(request)
  const email = clean(input?.email).toLowerCase()
  const password = typeof input?.password === 'string' ? input.password : ''
  if (!email || !password) return Response.json({ error: 'Enter your email and password.' }, { status: 400 })

  try {
    const token = await signIn(email, password)
    const administrator = isAdminToken(token)
    return Response.json({ ok: true, redirect: administrator ? '/admin-dashboard' : '/account' }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch {
    return Response.json({ error: 'Incorrect email or password.' }, { status: 401 })
  }
}
