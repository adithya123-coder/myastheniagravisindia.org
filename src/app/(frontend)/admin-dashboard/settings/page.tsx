import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { ADMIN_EMAIL } from '@/lib/admin-config'
import { WHATSAPP_COMMUNITY_URL, paymentsEnabled } from '@/lib/registration-config'

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#284c3c]/10 py-3 text-sm"><span className="text-[#5d6b63]">{k}</span><span>{children}</span></div>
)
const on = (v: boolean) => <Badge tone={v ? 'green' : 'amber'}>{v ? 'Configured' : 'Not configured'}</Badge>

export default async function SettingsPage() {
  await requireAdmin()
  return (
    <>
      <PageHeader title="Settings" subtitle="Current configuration. Values marked environment are changed in your Make environment variables." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Administrator access">
          <Row k="Authorised administrator">{ADMIN_EMAIL}</Row>
          <Row k="Password (environment: ADMIN_PASSWORD)">{on(!!process.env.ADMIN_PASSWORD)}</Row>
          <Row k="Session length">2 hours</Row>
          <p className="mt-3 text-xs text-[#718078]">To change the password, update ADMIN_PASSWORD and sign in again; the stored hash is updated automatically.</p>
        </Card>
        <Card title="Registration flow">
          <Row k="Payment required (PAYMENTS_ENABLED)">{paymentsEnabled() ? <Badge tone="green">Yes</Badge> : <Badge tone="grey">No: WhatsApp community flow</Badge>}</Row>
          <Row k="Razorpay keys">{on(!!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET))}</Row>
          <Row k="Razorpay webhook secret">{on(!!process.env.RAZORPAY_WEBHOOK_SECRET)}</Row>
          <Row k="Password-reset email (RESEND_API_KEY)">{on(!!process.env.RESEND_API_KEY)}</Row>
          <Row k="WhatsApp link"><span className="break-all text-xs">{WHATSAPP_COMMUNITY_URL}</span></Row>
        </Card>
      </div>
    </>
  )
}
