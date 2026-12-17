import { Badge, Card, Empty, PageHeader, payTone } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { fmtDate, getDB } from '@/lib/admin-data'
import { paymentsEnabled } from '@/lib/registration-config'

export default async function PaymentsPage() {
  await requireAdmin()
  const payload = await getDB()
  const [payments, ...counts] = await Promise.all([
    payload.find({ collection: 'payments', sort: '-createdAt', limit: 50, depth: 1, overrideAccess: true }),
    ...['pending', 'successful', 'failed', 'refunded'].map((s) =>
      payload.count({ collection: 'registrations', where: { paymentStatus: { equals: s } }, overrideAccess: true }).then((r) => r.totalDocs)),
  ])
  const labels = ['Legacy payment pending', 'Payment completed (verified)', 'Failed', 'Refunded']
  return (
    <>
      <PageHeader title="Payment Management" subtitle={paymentsEnabled() ? 'Razorpay payments are enabled.' : 'Payments are currently switched off: registration does not require payment, so registrations stay at "payment pending".'} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {labels.map((l, i) => <Card key={l}><p className="text-xs uppercase tracking-wider text-[#5d6b63]">{l}</p><p className="mt-2 font-serif text-3xl text-[#284c3c]">{counts[i]}</p></Card>)}
      </div>
      <Card title="Payment records">
        {payments.docs.length === 0 ? <Empty>No payment transactions exist. Payment records appear only when Razorpay is re-enabled.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase text-[#5d6b63]"><tr>{['Order', 'Registration', 'Amount', 'Status', 'Signature verified', 'Date'].map((h) => <th key={h} className="py-2 pr-4">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#284c3c]/10">{payments.docs.map((p) => (
              <tr key={p.id}><td className="py-2 pr-4 font-mono text-xs">{p.gatewayOrderId}</td><td className="pr-4">{typeof p.registration === 'object' ? p.registration.fullName : p.registration}</td><td className="pr-4">₹{p.amount}</td><td className="pr-4"><Badge tone={payTone(p.status)}>{p.status}</Badge></td><td className="pr-4">{p.signatureVerified ? 'Yes' : 'No'}</td><td>{fmtDate(p.createdAt)}</td></tr>
            ))}</tbody></table></div>
        )}
      </Card>
    </>
  )
}
