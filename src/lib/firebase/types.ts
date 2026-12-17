// Firestore data model for the independent Steady Within application.
// Timestamps are Firestore Timestamps in the database; the migration plan carries them as ISO strings.
import type { Timestamp } from 'firebase-admin/firestore'

export const COLLECTIONS = {
  users: 'users',
  registrations: 'registrations',
  registrationPrivate: 'private', // subcollection of registrations/{id}
  classPackages: 'classPackages',
  payments: 'payments',
  siteSettings: 'siteSettings',
  migrationRuns: 'migrationRuns',
} as const

export const REGISTRATION_PRIVATE_DOC_ID = 'medical'
export const SITE_SETTINGS_DOC_ID = 'public'

export type EmergencySymptoms = 'none' | 'breathing' | 'swallowing' | 'weakness'
export type RegistrationStatus = 'completed' | 'cancelled'
export type PaymentStatus = 'pending' | 'successful' | 'failed' | 'refunded'
/** Registrations may need no payment; payment transaction records never use this. */
export type RegistrationPaymentStatus = PaymentStatus | 'not_required'
export type WhatsappMembership = 'not_confirmed' | 'confirmed'

/** Provenance recorded on every imported document. */
export type MigrationMeta<T = Timestamp> = {
  source: 'payload'
  legacyId: string
  contentHash: string
  importedAt: T
}

/** users/{uid} - uid equals the Firebase Auth uid (the legacy Payload id for migrated accounts). */
export type UserProfileDoc<T = Timestamp> = {
  legacyPayloadId: string | null
  email: string
  emailLower: string
  name: string | null
  mobile: string | null
  city: string | null
  createdAt: T
  updatedAt: T
  lastLoginAt: T | null
  migration?: MigrationMeta<T>
}

/** registrations/{id} - contact, package and workflow state. No medical answers. */
export type RegistrationDoc<T = Timestamp> = {
  legacyPayloadId: string | null
  registrationCode: string
  customerUid: string | null
  fullName: string
  nameLower: string
  mobile: string
  email: string | null
  emailLower: string | null
  city: string
  selectedPackageId: string | null
  packageName: string | null
  amount: number | null
  registrationStatus: RegistrationStatus
  paymentStatus: RegistrationPaymentStatus
  whatsappConsent: boolean
  whatsappConsentAt: T | null
  whatsappConsentWithdrawnAt: T | null
  whatsappInvitationOffered: boolean
  whatsappMembership: WhatsappMembership
  gatewayOrderId: string | null
  gatewayPaymentId: string | null
  paidAt: T | null
  createdAt: T
  updatedAt: T
  migration?: MigrationMeta<T>
}

/** registrations/{id}/private/medical - administrator-only. */
export type RegistrationPrivateDoc<T = Timestamp> = {
  medicalClearance: boolean
  emergencySymptoms: EmergencySymptoms
  privacyConsent: boolean
  consentRecordedAt: T
  migration?: MigrationMeta<T>
}

/** classPackages/{id} */
export type ClassPackageDoc<T = Timestamp> = {
  legacyPayloadId: string | null
  name: string
  description: string
  price: number
  duration: string
  timing: string | null
  active: boolean
  createdAt: T
  updatedAt: T
  migration?: MigrationMeta<T>
}

/** payments/{id} - server-written after Razorpay verification. */
export type PaymentDoc<T = Timestamp> = {
  legacyPayloadId: string | null
  registrationId: string
  gatewayOrderId: string
  gatewayPaymentId: string | null
  amount: number
  currency: string
  status: PaymentStatus
  signatureVerified: boolean
  providerEventId: string | null
  createdAt: T
  updatedAt: T
  migration?: MigrationMeta<T>
}

/** siteSettings/public */
export type SiteSettingsDoc<T = Timestamp> = {
  trainerName: string | null
  trainerPhone: string | null
  websiteNotice: string | null
  /** Null when the source export has no updatedAt; the import time is in migration.importedAt. */
  updatedAt: T | null
  migration?: MigrationMeta<T>
}
