import { sameOrigin, signOut } from '@/lib/firebase/auth-server'

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  await signOut()
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
