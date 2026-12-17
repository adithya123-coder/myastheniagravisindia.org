import { PackageForm } from '@/components/admin/PackageForm'
import { Card, Empty, PageHeader } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { getDB } from '@/lib/admin-data'

export default async function PackagesPage() {
  await requireAdmin()
  const payload = await getDB()
  const { docs } = await payload.find({ collection: 'class-packages', limit: 100, sort: '-createdAt', depth: 0, overrideAccess: true })
  return (
    <>
      <PageHeader title="Class Packages" subtitle="Only active packages appear on the public registration form. Class timing is managed on each package." />
      <Card title="Add a package" className="mb-6"><PackageForm /></Card>
      {docs.length === 0 ? <Empty>No class packages yet. Add your first package above.</Empty> : (
        <div className="grid gap-4 xl:grid-cols-2">
          {docs.map((p) => (
            <Card key={p.id} title={p.name}><PackageForm pkg={{ id: String(p.id), name: p.name, description: p.description, price: p.price, duration: p.duration, timing: p.timing ?? '', active: p.active ?? true }} /></Card>
          ))}
        </div>
      )}
    </>
  )
}
