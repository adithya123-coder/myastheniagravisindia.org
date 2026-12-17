import { sameOrigin } from '@/lib/firebase/auth-server'
import { getAdmin } from '@/lib/admin-auth'
import { getDB } from '@/lib/admin-data'
import { parsePackage } from '@/lib/admin-packages'
import { readJSON } from '@/lib/account-validation'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  if (!(await getAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const parsed = parsePackage(await readJSON(request))
  if ('error' in parsed) return Response.json({ error: parsed.error }, { status: 400 })
  try {
    const payload = await getDB()
    await payload.update({ collection: 'class-packages', id: (await params).id, data: parsed.data, overrideAccess: true })
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: 'Could not save package.' }, { status: 500 })
  }
}
