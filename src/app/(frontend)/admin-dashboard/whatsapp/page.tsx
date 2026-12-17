import { ExternalLink } from 'lucide-react'

import { CopyButton } from '@/components/admin/CopyButton'
import { Card, PageHeader, StatCard, btnGhostCls } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { getDB } from '@/lib/admin-data'
import type { Where } from '@/lib/firebase/query'
import { WHATSAPP_COMMUNITY_URL } from '@/lib/registration-config'

export default async function WhatsAppPage() {
  await requireAdmin()
  const payload = await getDB()
  const c = (where: Where) => payload.count({ collection: 'registrations', where, overrideAccess: true }).then((r) => r.totalDocs)
  const [offered, consented, confirmed] = await Promise.all([
    c({ whatsappInvitationOffered: { equals: true } }),
    c({ whatsappConsent: { equals: true } }),
    c({ whatsappMembership: { equals: 'confirmed' } }),
  ])
  return (
    <>
      <PageHeader title="WhatsApp Community" />
      <Card title="Official invitation link" className="mb-6">
        <p className="break-all rounded-xl bg-[#f8f7f2] p-3 font-mono text-xs">{WHATSAPP_COMMUNITY_URL}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton text={WHATSAPP_COMMUNITY_URL} />
          <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className={btnGhostCls}><ExternalLink size={16} /> Open link</a>
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Invitation offered" value={offered} icon={<ExternalLink size={16} />} />
        <StatCard label="Privacy consent given" value={consented} icon={<ExternalLink size={16} />} />
        <StatCard label="Membership confirmed" value={confirmed} icon={<ExternalLink size={16} />} hint="Set manually per registration" />
      </div>
      <Card className="mt-6">
        <ul className="list-disc space-y-1 pl-5 text-sm text-[#5d6b63]">
          <li>Clicking the invitation link does not prove someone joined; membership is only marked confirmed when you verify it.</li>
          <li>No registration or medical data is ever sent to WhatsApp.</li>
          <li>Turn on admin approval in the WhatsApp group settings to control who joins.</li>
        </ul>
      </Card>
    </>
  )
}
