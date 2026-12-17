import type { Metadata } from 'next'

import { AdminShell } from '@/components/admin/AdminShell'
import { requireAdmin } from '@/lib/admin-auth'

export const metadata: Metadata = { title: 'Administrator Dashboard | Steady Within', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  return <AdminShell email={admin.email}>{children}</AdminShell>
}
