import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { RegistrationActions } from '@/components/admin/RegistrationActions'
import { Badge, Card, PageHeader, payTone } from '@/components/admin/ui'
import { requireAdmin } from '@/lib/admin-auth'
import { SYMPTOM_LABELS, findRegistrationById, fmtDate, regStatus, shortId } from '@/lib/admin-data'

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid gap-1 border-b border-[#284c3c]/10 py-2.5 text-sm sm:grid-cols-[220px_1fr]">
    <dt className="text-[#718078]">{label}</dt>
    <dd className="break-words text-[#292e2b]">{children}</dd>
  </div>
)
const yes = (v?: boolean | null) => (v ? <Badge tone="green">Yes</Badge> : <Badge tone="grey">No</Badge>)

export default async function RegistrationDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const r = await findRegistrationById(id)
  if (!r) notFound()
  const pkg = typeof r.selectedPackage === 'object' ? r.selectedPackage : null
  const status = regStatus(r)
  const needsMedicalReview =
    (Boolean(r.emergencySymptoms) && r.emergencySymptoms !== 'none') ||
    r.medicalClearance === false

  return (
    <>
      <Link href="/admin-dashboard/registrations" className="mb-4 inline-flex items-center gap-2 text-sm text-[#284c3c] hover:underline"><ArrowLeft size={16} /> Back to registrations</Link>
      <PageHeader title={r.fullName} subtitle={`Registration ${shortId(r)}`} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Personal information"><dl>
          <Row label="Full name">{r.fullName}</Row>
          <Row label="Email">{r.email ?? '—'}</Row>
          <Row label="Mobile number">{r.mobile}</Row>
          <Row label="City">{r.city}</Row>
        </dl></Card>
        <Card title="Package information"><dl>
          <Row label="Selected package">{pkg?.name ?? r.packageName ?? '—'}</Row>
          <Row label="Package amount (at registration)">{r.amount != null ? `₹${r.amount.toLocaleString('en-IN')}` : '—'}</Row>
          <Row label="Duration">{pkg?.duration ?? '—'}</Row>
          <Row label="Timing">{pkg?.timing ?? '—'}</Row>
          <Row label="Description">{pkg?.description ?? '—'}</Row>
        </dl></Card>
        <Card title="Medical and safety review">
          {needsMedicalReview && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Administrator review recommended</strong>
              <p className="mt-1">
                Review the reported symptoms and medical clearance before confirming class suitability.
              </p>
            </div>
          )}
          <dl>
          <Row label="Medical clearance confirmed">{typeof r.medicalClearance === 'boolean' ? yes(r.medicalClearance) : 'Not provided'}</Row>
          <Row label="Emergency symptoms selection">{r.emergencySymptoms ? (SYMPTOM_LABELS[r.emergencySymptoms] ?? r.emergencySymptoms) : 'Not provided'}</Row>
        </dl>
          <p className="mt-3 text-xs text-[#718078]">Only fields collected by the registration form are shown. Confidential: do not share.</p>
        </Card>
        <Card title="Consent information"><dl>
          <Row label="Privacy Policy and Class Terms">{yes(r.privacyConsent)}</Row>
          <Row label="WhatsApp privacy consent">{yes(r.whatsappConsent)}</Row>
          <Row label="Consent recorded at">{r.whatsappConsent ? fmtDate(r.whatsappConsentAt) : 'No active consent'}</Row>
          <Row label="Consent withdrawn at">{fmtDate(r.whatsappConsentWithdrawnAt)}</Row>
        </dl></Card>
        <Card title="Registration and status"><dl>
          <Row label="Registration ID">{shortId(r)} <span className="font-mono text-xs text-[#718078]">({r.registrationCode})</span></Row>
          <Row label="Customer account">{typeof r.customer === 'object' && r.customer ? r.customer.email : '—'}</Row>
          <Row label="Registration date">{fmtDate(r.createdAt)}</Row>
          <Row label="Registration status"><Badge tone={status === 'completed' ? 'green' : 'grey'}>{status === 'completed' ? 'Registration completed' : 'Cancelled'}</Badge></Row>
          <Row label="Payment status"><Badge tone={payTone(r.paymentStatus)}>{String(r.paymentStatus) === 'not_required' ? 'Not required' : r.paymentStatus === 'pending' ? 'Payment pending' : r.paymentStatus === 'successful' ? 'Payment completed (verified)' : r.paymentStatus}</Badge></Row>
          <Row label="WhatsApp invitation offered">{yes(r.whatsappInvitationOffered)}</Row>
          <Row label="WhatsApp membership">{r.whatsappMembership === 'confirmed' ? <Badge tone="green">Confirmed by admin</Badge> : <Badge tone="grey">Not confirmed</Badge>}</Row>
        </dl></Card>
        <RegistrationActions id={String(r.id)} status={status} membership={r.whatsappMembership ?? 'not_confirmed'} />
      </div>
    </>
  )
}
