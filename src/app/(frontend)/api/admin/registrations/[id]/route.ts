import { getAdmin } from '@/lib/admin-auth'
import { getDB } from '@/lib/admin-data'
import { readJSON } from '@/lib/account-validation'
import { sameOrigin } from '@/lib/firebase/auth-server'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  if (!(await getAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const input = await readJSON(request)
  const data: Record<string, string> = {}
  if (input?.registrationStatus === 'completed' || input?.registrationStatus === 'cancelled') {
    data.registrationStatus = input.registrationStatus
  }
  if (input?.whatsappMembership === 'confirmed' || input?.whatsappMembership === 'not_confirmed') {
    data.whatsappMembership = input.whatsappMembership
  }
  if (!Object.keys(data).length) return Response.json({ error: 'Nothing to update.' }, { status: 400 })
  const { id } = await params
  try {
    const payload = await getDB()
    await payload.update({ collection: 'registrations', id, data, overrideAccess: true })
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: 'Update failed.' }, { status: 500 })
  }
}
