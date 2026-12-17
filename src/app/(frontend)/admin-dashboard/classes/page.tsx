import { CalendarDays } from 'lucide-react'
import Link from 'next/link'

import { Badge, Card, Empty, PageHeader, btnGhostCls } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { getDB } from '@/lib/admin-data'

export default async function ClassManagementPage() {
  await requireAdmin()
  const payload = await getDB()
  const { docs } = await payload.find({
    collection: 'class-packages',
    limit: 100,
    sort: 'name',
    depth: 0,
    overrideAccess: true,
  })

  return (
    <>
      <PageHeader
        title="Class Management"
        subtitle="Current class availability and schedule information from your class packages."
        actions={
          <Link href="/admin-dashboard/packages" className={btnGhostCls}>
            Manage class packages
          </Link>
        }
      />
      {docs.length === 0 ? (
        <Empty>
          No classes are configured yet. Add a class package with its real duration and timing
          before publishing it.
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {docs.map((item) => (
            <Card key={item.id}>
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-[#dce8dc] text-[#284c3c]">
                  <CalendarDays size={18} />
                </span>
                <Badge tone={item.active ? 'green' : 'grey'}>
                  {item.active ? 'Available' : 'Not available'}
                </Badge>
              </div>
              <h2 className="mt-4 font-serif text-xl text-[#284c3c]">{item.name}</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#718078]">Duration</dt>
                  <dd className="text-right">{item.duration}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#718078]">Timing</dt>
                  <dd className="text-right">{item.timing || 'Not configured'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#718078]">Fee</dt>
                  <dd className="text-right">₹{item.price.toLocaleString('en-IN')}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-5 text-[#718078]">
                This project has no separate schedule collection. Class timing is managed on the
                package record, so this page never invents sessions or availability.
              </p>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
