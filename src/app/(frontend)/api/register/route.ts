import { randomUUID } from 'node:crypto'
import { createRegistration } from '@/lib/firebase/registrations'
import { currentUser, sameOrigin, updateOwnProfile } from '@/lib/firebase/auth-server'
import { isValidPhone, normalizePhone } from '@/lib/phone'
import type { EmergencySymptoms } from '@/lib/firebase/types'

type RegistrationInput = {
  fullName?: unknown
  mobile?: unknown
  email?: unknown
  city?: unknown
  selectedPackage?: unknown
  medicalClearance?: unknown
  privacyConsent?: unknown
  emergencySymptoms?: unknown
  whatsappConsent?: unknown
  idempotencyKey?: unknown
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden.' }, { status: 403 })
  const customer = await currentUser()
  if (!customer) {
    return Response.json({ error: 'Please sign in to register for classes.', authRequired: true }, { status: 401 })
  }

  const input = (await request.json().catch(() => null)) as RegistrationInput | null
  if (!input) return Response.json({ error: 'Invalid request.' }, { status: 400 })

  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : ''
  const mobile = normalizePhone(typeof input.mobile === 'string' ? input.mobile : '')
  const submittedEmail = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  const authenticatedEmail = customer.email?.trim().toLowerCase() ?? ''
  if (submittedEmail && submittedEmail !== authenticatedEmail) {
    return Response.json({ error: 'Use the email address associated with your signed-in account.' }, { status: 400 })
  }
  const email = authenticatedEmail
  const city = typeof input.city === 'string' ? input.city.trim() : ''
  const selectedPackage = typeof input.selectedPackage === 'string' ? input.selectedPackage.trim() : ''
  const submittedSymptoms = typeof input.emergencySymptoms === 'string' ? input.emergencySymptoms : ''
  const allowedSymptoms: readonly EmergencySymptoms[] = ['none', 'breathing', 'swallowing', 'weakness']

  if (!allowedSymptoms.includes(submittedSymptoms as EmergencySymptoms)) {
    return Response.json({ error: 'Select a valid symptom response.' }, { status: 400 })
  }

  const emergencySymptoms = submittedSymptoms as EmergencySymptoms

  if (typeof input.medicalClearance !== 'boolean') {
    return Response.json({ error: 'Select your medical-clearance response.' }, { status: 400 })
  }

  const medicalClearance = input.medicalClearance


  if (input.medicalClearance !== true) return Response.json({ error: 'Please consult your treating neurologist before registering.' }, { status: 422 })
  if (input.privacyConsent !== true) return Response.json({ error: 'Privacy and class terms consent is required.' }, { status: 422 })
  if (fullName.length < 2 || fullName.length > 120 || city.length < 2 || city.length > 100) {
    return Response.json({ error: 'Enter your full name and city.' }, { status: 400 })
  }
  if (!isValidPhone(mobile)) return Response.json({ error: 'Enter a valid mobile number.' }, { status: 400 })
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 })
  if (selectedPackage.length > 150 || selectedPackage.includes('/')) return Response.json({ error: 'Choose a valid class package.' }, { status: 400 })

  const idempotencyKey = typeof input.idempotencyKey === 'string' && input.idempotencyKey.length >= 8 && input.idempotencyKey.length <= 64
    ? input.idempotencyKey
    : randomUUID()

  try {
    const registrationCode = await createRegistration({
      uid: customer.id,
      fullName,
      mobile,
      email,
      city,
      packageId: selectedPackage,
      emergencySymptoms,
      medicalClearance,
      privacyConsent: true,
      whatsappConsent: input.whatsappConsent === true,
      idempotencyKey,
    })
    await updateOwnProfile(customer.id, { name: fullName, mobile, city }).catch(() => undefined)
    return Response.json({ registered: true, registrationCode }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Package unavailable.') return Response.json({ error: 'The selected package is no longer available. Please refresh and choose another.' }, { status: 409 })
    return Response.json({ error: 'We could not save your registration. Please try again.' }, { status: 500 })
  }
}
