import Link from 'next/link'

import { Card, Empty, PageHeader, btnCls, inputCls } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { findRegistrations, fmtDate, getDB, type Registration } from '@/lib/admin-data'

export default async function ParticipantsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin()
  const q = ((await searchParams).q ?? '').trim().toLowerCase().slice(0, 100)
  const payload = await getDB()
  const [regs, accounts] = await Promise.all([
    findRegistrations({}, { limit: 2000, page: 1, select: { fullName: true, mobile: true, email: true, city: true, packageName: true, createdAt: true } }),
    payload.count({ collection: 'users', overrideAccess: true }),
  ])
  // A participant is identified by mobile number across their registrations.
  type Participant = { name: string; mobile: string; email?: string | null; city: string; items: Registration[] }
  const map = new Map<string, Participant>()
  for (const r of regs.docs) {
    const entry = map.get(r.mobile) ?? { name: r.fullName, mobile: r.mobile, email: r.email, city: r.city, items: [] as Registration[] }
    entry.items.push(r)
    map.set(r.mobile, entry)
  }
  const list = [...map.values()].filter((p) => !q || [p.name, p.mobile, p.email ?? ''].some((v) => v.toLowerCase().includes(q)))
  return (
    <>
      <PageHeader title="Participants" subtitle={`${map.size} unique participant${map.size === 1 ? '' : 's'} · ${accounts.totalDocs} website account${accounts.totalDocs === 1 ? '' : 's'} (includes the administrator)`} />
      <form className="mb-5 flex gap-2"><input name="q" defaultValue={q} placeholder="Search name, mobile or email" className={inputCls} /><button className={btnCls}>Search</button></form>
      {list.length === 0 ? <Empty>No participants found.</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((p) => (
            <Card key={p.mobile}>
              <p className="font-serif text-xl text-[#284c3c]">{p.name}</p>
              <p className="text-sm text-[#5d6b63]">{p.mobile} · {p.email ?? 'no email'} · {p.city}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#82977b]">Registration history ({p.items.length})</p>
              <ul className="mt-1 space-y-1 text-sm">
                {p.items.map((r) => (
                  <li key={r.id}><Link className="underline" href={`/admin-dashboard/registrations/${r.id}`}>{r.packageName ?? 'Package'}</Link> <span className="text-[#718078]">· {fmtDate(r.createdAt)}</span></li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
