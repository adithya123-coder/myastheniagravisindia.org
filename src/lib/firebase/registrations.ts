import 'server-only'
import { createHash } from 'crypto'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb } from './admin'
import { COLLECTIONS as C, REGISTRATION_PRIVATE_DOC_ID } from './types'
import type { EmergencySymptoms } from './types'

type Input = {
  uid: string
  fullName: string
  mobile: string
  email: string
  city: string
  packageId: string
  emergencySymptoms: EmergencySymptoms
  medicalClearance: boolean
  privacyConsent: boolean
  whatsappConsent: boolean
  idempotencyKey: string
}

/** Payment-disabled registration. A repeated key, or a repeat within 10 minutes, reuses the record. Caller validates consent first. */
export async function createRegistration(i: Input) {
  if (!i.idempotencyKey || i.idempotencyKey.length < 8 || i.idempotencyKey.length > 64) {
    throw new Error('Invalid idempotency key.')
  }
  const db = adminDb()
  const id = createHash('sha256').update(`${i.uid}:${i.packageId}:${i.idempotencyKey}`).digest('hex').slice(0, 28)
  const ref = db.collection(C.registrations).doc(id)
  const lock = db.collection('registrationLocks').doc(createHash('sha256').update(`${i.uid}:${i.packageId}`).digest('hex'))
  return db.runTransaction(async (tx) => {
    const existing = await tx.get(ref)
    if (existing.exists) return existing.get('registrationCode') as string
    const recent = await tx.get(lock)
    if (recent.exists && Date.now() - recent.get('at') < 600_000) return recent.get('code') as string
    const pkg = i.packageId ? await tx.get(db.collection(C.classPackages).doc(i.packageId)) : null
    if (i.packageId && (!pkg?.exists || pkg.get('active') !== true)) throw new Error('Package unavailable.')
    const registrationCode = createHash('sha256').update(id).digest('hex').slice(0, 32)
    const now = FieldValue.serverTimestamp()
    tx.set(lock, { code: registrationCode, at: Date.now() })
    tx.create(ref, {
      legacyPayloadId: null, registrationCode, customerUid: i.uid,
      fullName: i.fullName, nameLower: i.fullName.toLowerCase(), mobile: i.mobile,
      email: i.email || null, emailLower: i.email.toLowerCase() || null, city: i.city,
      selectedPackageId: i.packageId || null, packageName: pkg?.get('name') ?? null, amount: pkg?.get('price') ?? null,
      registrationStatus: 'completed', paymentStatus: 'not_required',
      whatsappConsent: i.whatsappConsent, whatsappConsentAt: i.whatsappConsent ? now : null, whatsappInvitationOffered: i.whatsappConsent, whatsappConsentWithdrawnAt: null, whatsappMembership: 'not_confirmed',
      gatewayOrderId: null, gatewayPaymentId: null, paidAt: null, createdAt: now, updatedAt: now,
    })
    tx.create(ref.collection(C.registrationPrivate).doc(REGISTRATION_PRIVATE_DOC_ID), {
      medicalClearance: i.medicalClearance,
      emergencySymptoms: i.emergencySymptoms,
      privacyConsent: i.privacyConsent,
      consentRecordedAt: now,
    })
    return registrationCode
  })
}

/** Records or withdraws consent on the caller's own registration. Never touches membership. */
export async function recordWhatsappConsent(uid: string, registrationCode: string, consent: boolean) {
  const found = await adminDb().collection(C.registrations)
    .where('registrationCode', '==', registrationCode).where('customerUid', '==', uid).limit(1).get()
  if (found.empty) return { found: false as const, whatsappConsentAt: null }

  const registration = found.docs[0]
  const current = registration.data()
  const currentTimestamp = current.whatsappConsentAt
  const currentConsentAt = currentTimestamp?.toDate?.().toISOString?.()
    ?? (typeof currentTimestamp === 'string' ? currentTimestamp : null)

  if (consent) {
    const consentAt = current.whatsappConsent && currentConsentAt
      ? currentConsentAt
      : new Date().toISOString()
    if (!current.whatsappConsent || !currentConsentAt) {
      await registration.ref.update({
        whatsappConsent: true,
        whatsappConsentAt: FieldValue.serverTimestamp(),
        whatsappConsentWithdrawnAt: null,
        whatsappInvitationOffered: true,
        updatedAt: FieldValue.serverTimestamp(),
      })
    }
    return { found: true as const, whatsappConsentAt: consentAt }
  }

  if (current.whatsappConsent || current.whatsappConsentAt) {
    await registration.ref.update({
      whatsappConsent: false,
      whatsappConsentAt: null,
      whatsappConsentWithdrawnAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  }
  return { found: true as const, whatsappConsentAt: null }
}
