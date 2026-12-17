import 'server-only'

import { cert, getApp, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app'
import { getAuth, type Auth } from 'firebase-admin/auth'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'

// Server-only Firebase Admin SDK initialisation.
// Credentials come from the FIREBASE_SERVICE_ACCOUNT environment variable (the service-account JSON,
// as a single string). It must never be exposed through a NEXT_PUBLIC_* variable, committed, or logged.

function readServiceAccount(): ServiceAccount & { project_id?: string } {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured.')
  let parsed: Record<string, string>
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON.')
  }
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is missing required fields.')
  }
  const usingEmulator = Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST)
  if (parsed.project_id !== 'steady-within' && !(usingEmulator && parsed.project_id === 'demo-steady')) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT must belong to the steady-within project (or demo-steady in emulator tests).')
  }
  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    // Environment stores often escape newlines in the private key.
    privateKey: parsed.private_key.replace(/\\n/g, '\n'),
  }
}

export function getAdminApp(): App {
  if (getApps().length) return getApp()
  return initializeApp({ credential: cert(readServiceAccount()) })
}

export const adminAuth = (): Auth => getAuth(getAdminApp())
export const adminDb = (): Firestore => getFirestore(getAdminApp())
