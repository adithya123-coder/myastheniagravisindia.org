import { Download } from 'lucide-react'

import { Card, Empty, PageHeader, btnCls } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { getDB } from '@/lib/admin-data'

export default async function ReportsPage() {
  await requireAdmin()
  const payload = await getDB()
  const since = new Date(Date.now() - 29 * 864e5)
  since.setHours(0, 0, 0, 0)
  const { docs } = await payload.find({
    collection: 'registrations', where: { createdAt: { greater_than_equal: since.toISOString() } },
    limit: 5000, depth: 0, pagination: false, overrideAccess: true, select: { createdAt: true },
  })
  const all = await payload.find({ collection: 'registrations', limit: 5000, depth: 0, pagination: false, overrideAccess: true, select: { packageName: true, city: true } })
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const buckets = new Map<string, number>()
  for (let i = 0; i < 30; i++) buckets.set(day(new Date(since.getTime() + i * 864e5)), 0)
  for (const r of docs) { const k = day(new Date(r.createdAt)); buckets.set(k, (buckets.get(k) ?? 0) + 1) }
  const max = Math.max(1, ...buckets.values())
  const byPkg = new Map<string, number>()
  for (const r of all.docs) byPkg.set(r.packageName ?? 'Unknown', (byPkg.get(r.packageName ?? 'Unknown') ?? 0) + 1)
  return (
    <>
      <PageHeader title="Reports" actions={<a href="/api/admin/registrations/export" className={btnCls}><Download size={16} /> Download registrations (Excel)</a>} />
      <Card title="Registrations per day (last 30 days)" className="mb-6">
        {docs.length === 0 ? <Empty>No registrations in the last 30 days.</Empty> : (
          <div className="flex h-44 items-end gap-1" role="img" aria-label="Registrations per day">
            {[...buckets].map(([d, n]) => (
              <div key={d} title={`${d}: ${n}`} className="flex-1 rounded-t bg-[#82977b] transition hover:bg-[#284c3c]" style={{ height: `${(n / max) * 100}%`, minHeight: n ? 4 : 1 }} />
            ))}
          </div>
        )}
      </Card>
      <Card title="Registrations by package">
        {byPkg.size === 0 ? <Empty>No data yet.</Empty> : (
          <ul className="space-y-3">{[...byPkg].sort((a, b) => b[1] - a[1]).map(([name, n]) => (
            <li key={name}><div className="flex justify-between text-sm"><span>{name}</span><span className="font-medium">{n}</span></div>
              <div className="mt-1 h-2 rounded-full bg-[#dce8dc]"><div className="h-2 rounded-full bg-[#284c3c]" style={{ width: `${(n / all.docs.length) * 100}%` }} /></div></li>
          ))}</ul>
        )}
      </Card>
    </>
  )
}
