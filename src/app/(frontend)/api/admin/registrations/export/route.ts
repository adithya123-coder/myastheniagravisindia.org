import ExcelJS from 'exceljs'

import { getMedical } from '@/lib/firebase/db'

import { getAdmin } from '@/lib/admin-auth'
import { SYMPTOM_LABELS, fmtDate, findRegistrations, parseFilters, regStatus, shortId } from '@/lib/admin-data'

// Neutralise spreadsheet formula injection from participant-supplied text.
const safe = (v: unknown) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? ''))

export async function GET(request: Request) {
  if (!(await getAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const url = new URL(request.url)
  const sensitive = url.searchParams.get('sensitive') === 'yes'
  if (sensitive && url.searchParams.get('confirm') !== 'yes') {
    return Response.json({ error: 'Explicit confirmation is required for sensitive export.' }, { status: 400 })
  }
  const f = parseFilters(Object.fromEntries(url.searchParams))
  const { docs } = await findRegistrations(f, { limit: 5000, page: 1 })

  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Registrations')
  const columns = [
    'Registration ID', 'Full name', 'Mobile', 'Email', 'City', 'Package', 'Amount (INR)', 'Registered at',
    'Registration status', 'Payment status', 'WhatsApp invitation offered', 'WhatsApp consent', 'WhatsApp membership',
  ]
  if (sensitive) columns.push('Medical clearance', 'Emergency symptoms', 'Privacy and terms consent')
  ws.addRow(columns).font = { bold: true }
  for (const r of docs) {
    const row = [
      shortId(r), r.fullName, r.mobile, r.email ?? '', r.city, r.packageName ?? '', r.amount ?? '', fmtDate(r.createdAt),
      regStatus(r), r.paymentStatus, r.whatsappInvitationOffered ? 'Yes' : 'No', r.whatsappConsent ? 'Yes' : 'No',
      r.whatsappMembership === 'confirmed' ? 'Confirmed' : 'Not confirmed',
    ]
    if (sensitive) Object.assign(r, await getMedical(String(r.id)))
    if (sensitive) row.push(r.medicalClearance ? 'Yes' : 'No', (r.emergencySymptoms ? (SYMPTOM_LABELS[r.emergencySymptoms] ?? r.emergencySymptoms) : '—'), r.privacyConsent ? 'Yes' : 'No')
    ws.addRow(row.map(safe))
  }
  ws.columns.forEach((c) => (c.width = 22))
  const buffer = await wb.xlsx.writeBuffer()
  return new Response(buffer as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="steady-within-registrations${sensitive ? '-sensitive' : ''}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
