import { clean, isEmail, readJSON } from '@/lib/account-validation'
import { sameOrigin, sendReset } from '@/lib/firebase/auth-server'

const genericReply = {
  ok: true,
  message: 'If an account exists for that email, a password reset link has been sent.',
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  const input = await readJSON(request)
  const email = clean(input?.email).toLowerCase()
  if (!isEmail(email)) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 })

  // Do not reveal whether a user exists in Firebase Auth.
  await sendReset(email).catch(() => null)
  return Response.json(genericReply, { headers: { 'Cache-Control': 'no-store' } })
}
