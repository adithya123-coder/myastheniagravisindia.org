import { Download } from 'lucide-react'
import Link from 'next/link'

import { Badge, Card, Empty, PageHeader, btnCls, btnGhostCls, inputCls, payTone } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { PAGE_SIZE, findRegistrations, fmtDate, getDB, parseFilters, regStatus, shortId } from '@/lib/admin-data'

export default async function RegistrationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin()
  const f = parseFilters(await searchParams)
  const payload = await getDB()
  const [result, packages] = await Promise.all([
    findRegistrations(f),
    payload.find({ collection: 'class-packages', limit: 100, depth: 0, overrideAccess: true }),
  ])
  const qs = (extra: Record<string, string>) =>
    new URLSearchParams({ ...(f as Record<string, string>), ...extra }).toString()
  const exportQs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'page'))).toString()

  return (
    <>
      <PageHeader title="Registrations" subtitle={`${result.totalDocs} registration${result.totalDocs === 1 ? '' : 's'} found`} />
      <Card className="mb-5">
        <form method="get" className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
          <input name="q" defaultValue={f.q} placeholder="Search name, email or mobile" className={`${inputCls} md:col-span-3 xl:col-span-2`} />
          <select name="pkg" defaultValue={f.pkg ?? ''} className={inputCls}>
            <option value="">All packages</option>
            {packages.docs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select name="pay" defaultValue={f.pay ?? ''} className={inputCls}>
            <option value="">All payment statuses</option>
            {['not_required', 'pending', 'successful', 'failed', 'refunded'].map((s) => <option key={s} value={s}>Payment {s.replace('_', ' ')}</option>)}
          </select>
          <select name="status" defaultValue={f.status ?? ''} className={inputCls}>
            <option value="">All registration statuses</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <label className="text-xs text-[#5d6b63]">From <input type="date" name="from" defaultValue={f.from} className={inputCls} /></label>
          <label className="text-xs text-[#5d6b63]">To <input type="date" name="to" defaultValue={f.to} className={inputCls} /></label>
          <select name="sort" defaultValue={f.sort ?? 'newest'} className={`${inputCls} self-end`}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
          <div className="flex gap-2 self-end">
            <button className={btnCls}>Apply</button>
            <Link href="/admin-dashboard/registrations" className={btnGhostCls}>Reset</Link>
          </div>
        </form>
      </Card>

      <Card className="mb-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-[#284c3c]">Export to Excel</p>
            <p className="text-xs text-[#718078]">Exports all records matching the current filters. Medical information is excluded by default.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a href={`/api/admin/registrations/export?${exportQs}`} className={btnCls}><Download size={16} /> Export (no medical data)</a>
            <form method="get" action="/api/admin/registrations/export" className="flex flex-col gap-2 rounded-xl bg-[#f8f7f2] p-3">
              {Object.entries(f).filter(([k]) => k !== 'page').map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <input type="hidden" name="sensitive" value="yes" />
              <label className="flex items-start gap-2 text-xs text-[#5d6b63]">
                <input type="checkbox" name="confirm" value="yes" required className="mt-0.5" />
                I confirm I am authorised to export sensitive medical and consent information.
              </label>
              <button className={btnGhostCls}><Download size={16} /> Export with medical data</button>
            </form>
          </div>
        </div>
      </Card>

      <Card className="!p-0">
        {result.docs.length === 0 ? (
          <div className="p-5"><Empty>No registrations match your search.</Empty></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="bg-[#dce8dc]/60 text-xs uppercase tracking-wider text-[#284c3c]">
                <tr>{['ID', 'Full name', 'Mobile', 'Email', 'City', 'Package', 'Registered', 'Payment', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#284c3c]/10">
                {result.docs.map((r) => (
                  <tr key={r.id} className="transition hover:bg-[#f8f7f2]">
                    <td className="px-4 py-3 font-mono text-xs">{shortId(r)}</td>
                    <td className="px-4 py-3 font-medium text-[#284c3c]">{r.fullName}</td>
                    <td className="px-4 py-3">{r.mobile}</td>
                    <td className="px-4 py-3">{r.email ?? '—'}</td>
                    <td className="px-4 py-3">{r.city}</td>
                    <td className="px-4 py-3">{r.packageName ?? '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                    <td className="px-4 py-3"><Badge tone={payTone(r.paymentStatus)}>{(r.paymentStatus as string) === 'not_required' ? 'Not required' : r.paymentStatus === 'pending' ? 'Payment pending' : r.paymentStatus === 'successful' ? 'Payment completed' : r.paymentStatus}</Badge></td>
                    <td className="px-4 py-3"><Badge tone={regStatus(r) === 'completed' ? 'green' : 'grey'}>{regStatus(r) === 'completed' ? 'Registration completed' : 'Cancelled'}</Badge></td>
                    <td className="px-4 py-3"><Link href={`/admin-dashboard/registrations/${r.id}`} className="font-medium text-[#284c3c] underline">View details</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {result.totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="text-[#5d6b63]">Page {result.page} of {result.totalPages} · {PAGE_SIZE} per page</span>
          <div className="flex gap-2">
            {result.hasPrevPage && <Link className={btnGhostCls} href={`?${qs({ page: String((result.page ?? 1) - 1) })}`}>Previous</Link>}
            {result.hasNextPage && <Link className={btnGhostCls} href={`?${qs({ page: String((result.page ?? 1) + 1) })}`}>Next</Link>}
          </div>
        </div>
      )}
    </>
  )
}
