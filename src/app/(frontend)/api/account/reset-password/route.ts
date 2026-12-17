import { passwordError, readJSON } from '@/lib/account-validation'
import { resetPassword, sameOrigin } from '@/lib/firebase/auth-server'

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  const input = await readJSON(request)
  const code = typeof input?.token === 'string' ? input.token : ''
  const weak = passwordError(input?.password)
  if (weak) return Response.json({ error: weak }, { status: 400 })
  if (!code) return Response.json({ error: 'This reset link is invalid.' }, { status: 400 })

  try {
    await resetPassword(code, input?.password as string)
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ error: 'This reset link is invalid or has expired. Please request a new one.' }, { status: 400 })
  }
}
