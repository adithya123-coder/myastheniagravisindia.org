import { currentUser, sameOrigin } from '@/lib/firebase/auth-server'
import { recordWhatsappConsent } from '@/lib/firebase/registrations'
import { WHATSAPP_COMMUNITY_URL } from '@/lib/registration-config'

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  const user = await currentUser()
  if (!user) return Response.json({ error: 'Please sign in.' }, { status: 401 })

  const input = await request.json().catch(() => null)
  const code = input?.registrationCode
  const consent = input?.consent
  if (typeof code !== 'string' || !code.trim() || code.length > 128 || typeof consent !== 'boolean') {
    return Response.json({ error: 'A registration and consent choice are required.' }, { status: 400 })
  }

  const result = await recordWhatsappConsent(user.id, code.trim(), consent)
  if (!result.found) return Response.json({ error: 'Registration not found.' }, { status: 404 })
  return Response.json({
    consent,
    whatsappConsentAt: result.whatsappConsentAt,
    url: consent ? WHATSAPP_COMMUNITY_URL : null,
  }, { headers: { 'Cache-Control': 'no-store' } })
}
