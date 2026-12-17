import 'server-only'

import { FieldPath, FieldValue, Timestamp, type Query } from 'firebase-admin/firestore'
import { adminDb } from './admin'
import { currentUser } from './auth-server'
import { matches, type Doc, type Where } from './query'

const COLLECTIONS: Record<string, string> = {
  registrations: 'registrations',
  'class-packages': 'classPackages',
  payments: 'payments',
  users: 'users',
}
const MAX_DOCUMENTS_PER_READ = 20_000
const PAGE_CHUNK = 1_000

function normalize(value: any): any {
  if (value instanceof Timestamp) return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(normalize)
  if (value && typeof value === 'object') {
    if (typeof value.path === 'string' && typeof value.id === 'string') return value.id
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, normalize(nested)]))
  }
  return value
}

function plain(id: string, source: Doc): Doc {
  const data = normalize(source) as Doc
  const output: Doc = { id, ...data }
  if (data.selectedPackageId !== undefined) output.selectedPackage = data.selectedPackageId
  if (data.customerUid !== undefined) output.customer = data.customerUid
  if (data.registrationId !== undefined) output.registration = data.registrationId
  return output
}

async function isAdmin() {
  return (await currentUser())?.role === 'admin'
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error('Forbidden')
}

async function getCollectionDocuments(collection: string): Promise<Doc[]> {
  const firestoreName = COLLECTIONS[collection]
  if (!firestoreName) throw new Error('Unsupported collection')
  const user = await currentUser()
  const admin = user?.role === 'admin'
  const ref = adminDb().collection(firestoreName)

  let query: Query = ref
  if (collection === 'class-packages' && !admin) {
    query = query.where('active', '==', true)
  } else if (collection === 'registrations' && !admin) {
    if (!user) throw new Error('Forbidden')
    query = query.where('customerUid', '==', user.id)
  } else if (collection === 'users' || collection === 'payments' || (collection === 'registrations' && admin)) {
    if (!admin) throw new Error('Forbidden')
  } else if (collection !== 'class-packages') {
    throw new Error('Forbidden')
  }

  const output: Doc[] = []
  let snapshot = await query.orderBy(FieldPath.documentId()).limit(PAGE_CHUNK).get()
  while (!snapshot.empty) {
    output.push(...snapshot.docs.map((document) => plain(document.id, document.data())))
    if (output.length > MAX_DOCUMENTS_PER_READ) {
      throw new Error(`Collection ${collection} exceeds the safe read limit. Use a paginated query.`)
    }
    if (snapshot.size < PAGE_CHUNK) break
    snapshot = await query.orderBy(FieldPath.documentId()).startAfter(snapshot.docs[snapshot.docs.length - 1]).limit(PAGE_CHUNK).get()
  }
  return output
}

async function populateRegistration(document: Doc): Promise<Doc> {
  const [packageSnapshot, customerSnapshot, medical] = await Promise.all([
    typeof document.selectedPackageId === 'string'
      ? adminDb().collection('classPackages').doc(document.selectedPackageId).get()
      : Promise.resolve(null),
    typeof document.customerUid === 'string'
      ? adminDb().collection('users').doc(document.customerUid).get()
      : Promise.resolve(null),
    getMedical(String(document.id)),
  ])
  return {
    ...document,
    selectedPackage: packageSnapshot?.exists
      ? plain(packageSnapshot.id, packageSnapshot.data() ?? {})
      : null,
    customer: customerSnapshot?.exists
      ? {
          id: customerSnapshot.id,
          email: customerSnapshot.get('email') ?? null,
          name: customerSnapshot.get('name') ?? null,
        }
      : null,
    ...medical,
  }
}

/** Small compatibility surface used by existing server-rendered pages; it is backed only by Firestore. */
export const firestoreDB = {
  async find(args: {
    collection: string
    where?: Where
    sort?: string
    limit?: number
    page?: number
    pagination?: boolean
    depth?: number
    select?: Record<string, boolean>
    overrideAccess?: boolean
  }) {
    let documents = (await getCollectionDocuments(args.collection)).filter((doc) => matches(doc, args.where ?? {}))
    if (args.sort) {
      const descending = args.sort.startsWith('-')
      const field = args.sort.replace(/^-/, '')
      documents.sort((a, b) => {
        const av = a[field] ?? ''
        const bv = b[field] ?? ''
        const order = av > bv ? 1 : av < bv ? -1 : 0
        return descending ? -order : order
      })
    }

    const totalDocs = documents.length
    const limit = Math.max(1, Math.min(5_000, Number(args.limit ?? 10) || 1))
    const page = Math.max(1, Number(args.page ?? 1) || 1)
    const totalPages = Math.max(1, Math.ceil(totalDocs / limit))
    if (args.pagination !== false) documents = documents.slice((page - 1) * limit, page * limit)

    if (args.depth && args.collection === 'payments') {
      documents = await Promise.all(documents.map(async (payment) => {
        const registrationId = String(payment.registrationId ?? payment.registration ?? '')
        if (!registrationId) return payment
        const registration = await adminDb().collection('registrations').doc(registrationId).get()
        return registration.exists ? { ...payment, registration: plain(registration.id, registration.data() ?? {}) } : payment
      }))
    } else if (args.depth && args.collection === 'registrations') {
      await requireAdmin()
      documents = await Promise.all(documents.map(populateRegistration))
    }

    if (args.select) {
      const selected = Object.keys(args.select).filter((key) => args.select?.[key])
      documents = documents.map((doc) => Object.fromEntries([['id', doc.id], ...selected.filter((key) => key in doc).map((key) => [key, doc[key]])]))
    }

    return {
      docs: documents,
      totalDocs,
      totalPages: args.pagination === false ? 1 : totalPages,
      page,
      hasNextPage: args.pagination !== false && page < totalPages,
      hasPrevPage: args.pagination !== false && page > 1,
    }
  },

  async count(args: { collection: string; where?: Where; overrideAccess?: boolean }) {
    const documents = await getCollectionDocuments(args.collection)
    return { totalDocs: documents.filter((doc) => matches(doc, args.where ?? {})).length }
  },

  async findByID(args: { collection: string; id: string | number; depth?: number; overrideAccess?: boolean }) {
    await requireAdmin()
    const firestoreName = COLLECTIONS[args.collection]
    if (!firestoreName) throw new Error('Unsupported collection')
    const snapshot = await adminDb().collection(firestoreName).doc(String(args.id)).get()
    if (!snapshot.exists) throw new Error('Not found')
    const output = plain(snapshot.id, snapshot.data() ?? {})
    if (args.collection === 'registrations') return populateRegistration(output)
    return output
  },

  async create(args: { collection: string; data: Doc; overrideAccess?: boolean }) {
    await requireAdmin()
    if (args.collection !== 'class-packages') throw new Error('Unsupported create operation')
    const now = FieldValue.serverTimestamp()
    const ref = await adminDb().collection('classPackages').add({
      ...args.data,
      legacyPayloadId: null,
      createdAt: now,
      updatedAt: now,
    })
    return { id: ref.id, ...args.data }
  },

  async update(args: { collection: string; id: string | number; data: Doc; overrideAccess?: boolean }) {
    await requireAdmin()
    const allowed = args.collection === 'class-packages'
      ? ['name', 'description', 'price', 'duration', 'timing', 'active']
      : args.collection === 'registrations'
        ? ['registrationStatus', 'whatsappMembership']
        : []
    if (!allowed.length || Object.keys(args.data).length === 0 || Object.keys(args.data).some((key) => !allowed.includes(key))) {
      throw new Error('Unsupported update operation')
    }
    if (args.collection === 'registrations') {
      if (args.data.registrationStatus !== undefined && !['completed', 'cancelled'].includes(args.data.registrationStatus)) throw new Error('Invalid registration status')
      if (args.data.whatsappMembership !== undefined && !['not_confirmed', 'confirmed'].includes(args.data.whatsappMembership)) throw new Error('Invalid WhatsApp membership status')
    }
    const firestoreName = COLLECTIONS[args.collection]
    const ref = adminDb().collection(firestoreName).doc(String(args.id))
    await ref.update({ ...args.data, updatedAt: FieldValue.serverTimestamp() })
    return { id: String(args.id), ...args.data }
  },

  async findGlobal(_args?: { slug?: string; overrideAccess?: boolean }) {
    const snapshot = await adminDb().doc('siteSettings/public').get()
    const data = snapshot.data() ?? {}
    // Only these contact fields are intended to be public on the confirmation page.
    return {
      trainerName: typeof data.trainerName === 'string' ? data.trainerName : null,
      trainerPhone: typeof data.trainerPhone === 'string' ? data.trainerPhone : null,
      websiteNotice: typeof data.websiteNotice === 'string' ? data.websiteNotice : null,
    }
  },
}

/** Administrator-only. Medical data is stored separately from registration contact/workflow data. */
export async function getMedical(id: string) {
  await requireAdmin()
  const snapshot = await adminDb().doc(`registrations/${id}/private/medical`).get()
  return snapshot.data() ? normalize(snapshot.data()) : {}
}
