import 'server-only'

import { firestoreDB } from '@/lib/firebase/db'
import type { Where } from '@/lib/firebase/query'

export const PAGE_SIZE = 15
export const getDB = async () => firestoreDB

export type Registration = {
  id: string
  registrationCode?: string | null
  fullName: string
  mobile: string
  email?: string | null
  city: string
  packageName?: string | null
  selectedPackage?: string | {
    id: string
    name?: string | null
    duration?: string | null
    timing?: string | null
    description?: string | null
  } | null
  amount?: number | null
  createdAt?: string | null
  registrationStatus?: 'completed' | 'cancelled' | null
  paymentStatus?: string | null
  whatsappInvitationOffered?: boolean
  whatsappConsent?: boolean
  whatsappConsentAt?: string | null
  whatsappMembership?: 'confirmed' | 'not_confirmed'
  medicalClearance?: boolean
  emergencySymptoms?: string
  privacyConsent?: boolean
  whatsappConsentWithdrawnAt?: string | null
  customer?: { id: string; email?: string | null; name?: string | null } | null
}

export type RegFilters = {
  q?: string
  pkg?: string
  pay?: string
  status?: string
  from?: string
  to?: string
  sort?: string
  page?: string
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export function parseFilters(sp: Record<string, string | string[] | undefined>): RegFilters {
  const out: RegFilters = {}
  for (const key of ['q', 'pkg', 'pay', 'status', 'from', 'to', 'sort', 'page'] as const) {
    const value = one(sp[key]).trim().slice(0, 100)
    if (value) out[key] = value
  }
  return out
}

const validDate = (value?: string) => (value && !Number.isNaN(Date.parse(value)) ? value : undefined)

export function buildWhere(filters: RegFilters): Where {
  const and: Where[] = []
  if (filters.q) {
    and.push({ or: [
      { fullName: { contains: filters.q } },
      { email: { contains: filters.q } },
      { mobile: { contains: filters.q } },
    ] })
  }
  if (filters.pkg) and.push({ selectedPackage: { equals: filters.pkg } })
  if (filters.pay && ['not_required', 'pending', 'successful', 'failed', 'refunded'].includes(filters.pay)) {
    and.push({ paymentStatus: { equals: filters.pay } })
  }
  if (filters.status === 'completed') {
    and.push({ or: [{ registrationStatus: { equals: 'completed' } }, { registrationStatus: { exists: false } }] })
  } else if (filters.status === 'cancelled') {
    and.push({ registrationStatus: { equals: 'cancelled' } })
  }
  const from = validDate(filters.from)
  const to = validDate(filters.to)
  if (from) and.push({ createdAt: { greater_than_equal: new Date(from).toISOString() } })
  if (to) {
    const end = new Date(to)
    end.setUTCHours(23, 59, 59, 999)
    and.push({ createdAt: { less_than_equal: end.toISOString() } })
  }
  return and.length ? { and } : {}
}

export type RegistrationPage = {
  docs: Registration[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

/** Typed Firestore adapter for registration pages. Firestore's compatibility layer
 * returns generic documents; these records are normalized with an `id` by `plain()`.
 */
export async function findRegistrations(
  filters: RegFilters,
  options: { limit?: number; page?: number; select?: Record<string, boolean> } = {},
): Promise<RegistrationPage> {
  const result = await firestoreDB.find({
    collection: 'registrations',
    where: buildWhere(filters),
    sort: filters.sort === 'oldest' ? 'createdAt' : '-createdAt',
    limit: options.limit ?? PAGE_SIZE,
    page: options.page ?? Math.max(1, Number(filters.page) || 1),
    depth: 0,
    select: options.select,
  })
  return { ...result, docs: result.docs as unknown as Registration[] }
}

export async function findRegistrationById(id: string): Promise<Registration | null> {
  try {
    const record = await firestoreDB.findByID({
      collection: 'registrations',
      id,
      depth: 1,
      overrideAccess: true,
    })
    return record as unknown as Registration
  } catch {
    return null
  }
}

export const shortId = (record: Pick<Registration, 'registrationCode' | 'id'>) =>
  `SW-${(record.registrationCode ?? String(record.id)).slice(0, 8).toUpperCase()}`

export const fmtDate = (value?: string | null) => value
  ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  : '—'

export const regStatus = (record: Registration) => record.registrationStatus ?? 'completed'

export const SYMPTOM_LABELS: Record<string, string> = {
  none: 'No severe or rapidly worsening symptoms',
  breathing: 'Breathing difficulty',
  swallowing: 'Severe swallowing difficulty',
  weakness: 'Rapidly worsening weakness',
}
