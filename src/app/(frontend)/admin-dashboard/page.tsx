import { ClipboardList, CreditCard, Package, UserCheck, UserPlus } from 'lucide-react'
import Link from 'next/link'

import { Badge, Card, Empty, PageHeader, StatCard, payTone } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { fmtDate, getDB, regStatus, shortId } from '@/lib/admin-data'

export default async function OverviewPage() {
  await requireAdmin()
  const payload = await getDB()
  const week = new Date(Date.now() - 7 * 864e5).toISOString()
  const count = (collection: 'registrations' | 'class-packages', where = {}) =>
    payload.count({ collection, where, overrideAccess: true }).then((r) => r.totalDocs)
  const [total, fresh, active, pending, packages, recent] = await Promise.all([
    count('registrations'),
    count('registrations', { createdAt: { greater_than_equal: week } }),
    count('registrations', {
      or: [{ registrationStatus: { equals: 'completed' } }, { registrationStatus: { exists: false } }],
    }),
    count('registrations', { paymentStatus: { equals: 'pending' } }),
    count('class-packages', { active: { equals: true } }),
    payload.find({ collection: 'registrations', sort: '-createdAt', limit: 6, depth: 0, overrideAccess: true }),
  ])
  return (
    <>
      <PageHeader title="Overview" subtitle="Live figures from your registration database." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total registrations" value={total} icon={<ClipboardList size={18} />} />
        <StatCard label="New (last 7 days)" value={fresh} icon={<UserPlus size={18} />} />
        <StatCard label="Active participants" value={active} icon={<UserCheck size={18} />} hint="Registrations not cancelled" />
        <StatCard label="Legacy pending payments" value={pending} icon={<CreditCard size={18} />} hint="Historical records" />
        <StatCard label="Available packages" value={packages} icon={<Package size={18} />} />
      </div>
      <Card title="Recent registrations" className="mt-6">
        {recent.docs.length === 0 ? (
          <Empty>No registrations have been submitted yet.</Empty>
        ) : (
          <ul className="divide-y divide-[#284c3c]/10">
            {recent.docs.map((r) => (
              <li key={r.id}>
                <Link href={`/admin-dashboard/registrations/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-[#f8f7f2]">
                  <div>
                    <p className="font-medium text-[#284c3c]">{r.fullName}</p>
                    <p className="text-xs text-[#718078]">{shortId(r)} · {r.packageName ?? '—'} · {fmtDate(r.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge tone={regStatus(r) === 'completed' ? 'green' : 'grey'}>{regStatus(r) === 'completed' ? 'Registered' : 'Cancelled'}</Badge>
                    <Badge tone={payTone(r.paymentStatus)}>Payment {String(r.paymentStatus).replace('_', ' ')}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
