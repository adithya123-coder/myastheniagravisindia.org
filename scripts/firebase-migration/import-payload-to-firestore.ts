/**
 * Payload -> Firebase (Auth + Firestore) migration tool for Steady Within.
 *
 * SAFE BY DEFAULT
 *   - Default mode is a DRY RUN: it only reads the local backup, validates, and writes a report.
 *     It never initialises the Firebase SDK and never contacts Firebase.
 *   - Writing requires ALL of: --execute, --confirm-project steady-within,
 *     --confirm-region asia-south1 (the confirmed region of the (default) database), and FIREBASE_SERVICE_ACCOUNT.
 *   - Idempotent: documents use deterministic IDs and are created only if absent. An existing
 *     document with identical content is skipped; a differing one is reported as a conflict and
 *     is NEVER overwritten.
 *   - Passwords are never imported. Payload hashes/salts/reset tokens are dropped by the transform.
 *   - Reports contain IDs, counts and hashes only (no names, emails, phones or medical answers).
 *
 * Usage (from the project root; Node 24 runs TypeScript directly):
 *   node scripts/firebase-migration/import-payload-to-firestore.ts --backup .tmp-backup/payload-export-<ts>
 *   node scripts/firebase-migration/import-payload-to-firestore.ts --backup <dir> --verify          (read-only, needs credentials)
 *   node scripts/firebase-migration/import-payload-to-firestore.ts --backup <dir> --execute \
 *        --confirm-project steady-within --confirm-region asia-south1
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type {
  ClassPackageDoc,
  EmergencySymptoms,
  PaymentDoc,
  PaymentStatus,
  RegistrationPaymentStatus,
  RegistrationDoc,
  RegistrationPrivateDoc,
  RegistrationStatus,
  SiteSettingsDoc,
  UserProfileDoc,
  WhatsappMembership,
} from '../../src/lib/firebase/types'

const PROJECT_ID = 'steady-within'
const DATABASE_ID = '(default)'
// Confirmed in the Firebase console: Native mode, Standard edition, Mumbai.
const FIRESTORE_REGION = 'asia-south1'
const ADMIN_EMAIL = 'myastheniagravisindia@gmail.com'
const TIMESTAMP_KEYS = new Set(['createdAt', 'updatedAt', 'lastLoginAt', 'paidAt', 'consentRecordedAt', 'whatsappConsentAt', 'whatsappConsentWithdrawnAt'])
const REQUIRED_BACKUP_FILES = ['users.json', 'registrations.json', 'class-packages.json', 'payments.json', 'global-site-settings.json'] as const

type Row = Record<string, unknown>
type PlannedDoc = { path: string; collection: string; legacyId: string; data: Row; contentHash: string }
type PlannedAuthUser = { uid: string; email: string; displayName: string | null; admin: boolean; legacyId: string }
type Plan = {
  authUsers: PlannedAuthUser[]
  docs: PlannedDoc[]
  source: Record<string, number>
  excluded: Record<string, string[]>
  skipped: Record<string, number>
  problems: string[]
  warnings: string[]
}

// ---------- helpers ----------
const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Row)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null)
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const bool = (v: unknown): boolean => v === true
const iso = (v: unknown): string | null => {
  if (typeof v !== 'string') return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]): T | null =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : null
const relationId = (v: unknown): string | null => {
  if (typeof v === 'string' && v.trim()) return v.trim()
  if (v && typeof v === 'object') {
    const record = v as Record<string, unknown>
    if (typeof record.id === 'string' && record.id.trim()) return record.id.trim()
  }
  return null
}

// ---------- backup loading and integrity ----------
export function loadBackup(dir: string) {
  const read = (name: string) => JSON.parse(readFileSync(path.join(dir, name), 'utf8')) as unknown
  const manifestPath = path.join(dir, 'MANIFEST.json')
  const exclusionsPath = path.join(dir, 'IMPORT-EXCLUSIONS.json')
  if (!existsSync(manifestPath)) throw new Error('MANIFEST.json is missing from the backup.')
  if (!existsSync(exclusionsPath)) {
    throw new Error('IMPORT-EXCLUSIONS.json is required. Create it with explicit confirmedSynthetic.users and confirmedSynthetic.registrations arrays (empty arrays when none are excluded).')
  }

  const manifest = read('MANIFEST.json') as { sha256?: Record<string, string> }
  if (!manifest.sha256 || typeof manifest.sha256 !== 'object' || Array.isArray(manifest.sha256)) {
    throw new Error('MANIFEST.json must contain a sha256 object.')
  }
  const mismatches: string[] = []
  const fileHashes: Record<string, string> = {}
  for (const name of REQUIRED_BACKUP_FILES) {
    const expected = manifest.sha256[name]
    if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/i.test(expected)) {
      throw new Error(`MANIFEST.json is missing a valid SHA-256 checksum for ${name}.`)
    }
    const filePath = path.join(dir, name)
    if (!existsSync(filePath)) throw new Error(`Required backup file is missing: ${name}.`)
    const actual = sha256(readFileSync(filePath))
    fileHashes[name] = actual
    if (actual.toLowerCase() !== expected.toLowerCase()) mismatches.push(name)
  }

  const exclusions = read('IMPORT-EXCLUSIONS.json') as { confirmedSynthetic?: { users?: string[]; registrations?: string[] } }
  if (!exclusions.confirmedSynthetic || !Array.isArray(exclusions.confirmedSynthetic.users) || !Array.isArray(exclusions.confirmedSynthetic.registrations)) {
    throw new Error('IMPORT-EXCLUSIONS.json must include confirmedSynthetic.users and confirmedSynthetic.registrations arrays.')
  }
  if (![...exclusions.confirmedSynthetic.users, ...exclusions.confirmedSynthetic.registrations].every((id) => typeof id === 'string' && id.trim().length > 0)) {
    throw new Error('IMPORT-EXCLUSIONS.json contains an invalid exclusion ID.')
  }

  return {
    users: read('users.json') as Row[],
    registrations: read('registrations.json') as Row[],
    classPackages: read('class-packages.json') as Row[],
    payments: read('payments.json') as Row[],
    siteSettings: read('global-site-settings.json') as Row,
    exclusions: { confirmedSynthetic: { users: exclusions.confirmedSynthetic.users, registrations: exclusions.confirmedSynthetic.registrations } },
    manifestMismatches: mismatches,
    fileHashes,
    exclusionsFileHash: sha256(readFileSync(exclusionsPath)),
  }
}

// ---------- transform (pure) ----------
export function buildPlan(b: ReturnType<typeof loadBackup>): Plan {
  const plan: Plan = {
    authUsers: [],
    docs: [],
    source: {
      users: b.users.length,
      registrations: b.registrations.length,
      classPackages: b.classPackages.length,
      payments: b.payments.length,
      siteSettings: 1,
    },
    excluded: { users: [], registrations: [] },
    skipped: {},
    problems: [],
    warnings: [],
  }
  const excludedUsers = new Set(b.exclusions.confirmedSynthetic.users)
  const excludedRegs = new Set(b.exclusions.confirmedSynthetic.registrations)
  const add = (p: string, collection: string, legacyId: string, data: Row) => {
    plan.docs.push({ path: p, collection, legacyId, data, contentHash: sha256(canonical(data)) })
  }

  // Users -> Auth accounts (no password) + profile documents
  const includedUids = new Set<string>()
  for (const u of b.users) {
    const id = str(u.id)
    const email = str(u.email)?.toLowerCase() ?? null
    if (!id || !email) {
      plan.problems.push(`user ${id ?? '?'}: missing id or email`)
      continue
    }
    if (email === 'flow.tester@example.com' && !excludedUsers.has(id)) {
      plan.problems.push(`user ${id}: known synthetic flow tester account is not listed in IMPORT-EXCLUSIONS.json`)
      continue
    }
    if (excludedUsers.has(id)) {
      plan.excluded.users.push(id)
      continue
    }
    includedUids.add(id)
    const isAdmin = u.role === 'admin' && email === ADMIN_EMAIL
    if (u.role === 'admin' && !isAdmin) plan.problems.push(`user ${id}: has admin role but email is not the allowlisted administrator`)
    plan.authUsers.push({ uid: id, email, displayName: str(u.name), admin: isAdmin, legacyId: id })
    const createdAt = iso(u.createdAt)
    const updatedAt = iso(u.updatedAt) ?? createdAt
    if (!createdAt || !updatedAt) plan.problems.push(`user ${id}: invalid timestamps`)
    const data: UserProfileDoc<string> = {
      legacyPayloadId: id,
      email,
      emailLower: email,
      name: str(u.name),
      mobile: str(u.mobile),
      city: str(u.city),
      createdAt: createdAt ?? '',
      updatedAt: updatedAt ?? '',
      lastLoginAt: iso(u.lastLoginAt),
    }
    add(`users/${id}`, 'users', id, data as Row)
  }
  if (!plan.authUsers.some((u) => u.admin)) plan.problems.push('no administrator account found for the allowlisted email')
  if (plan.authUsers.filter((u) => u.admin).length > 1) plan.problems.push('more than one administrator account planned')

  // Registrations -> main doc + private medical doc
  const REG_STATUS = ['completed', 'cancelled'] as const
  const PAY_STATUS = ['pending', 'successful', 'failed', 'refunded'] as const
  const REGISTRATION_PAY_STATUS = ['not_required', ...PAY_STATUS] as const
  const SYMPTOMS = ['none', 'breathing', 'swallowing', 'weakness'] as const
  const MEMBERSHIP = ['not_confirmed', 'confirmed'] as const
  const codes = new Set<string>()
  for (const r of b.registrations) {
    const id = str(r.id)
    if (!id) {
      plan.problems.push('registration without id')
      continue
    }
    if (str(r.email)?.toLowerCase() === 'flow.tester@example.com' && !excludedRegs.has(id)) {
      plan.problems.push(`registration ${id}: known synthetic flow tester registration is not listed in IMPORT-EXCLUSIONS.json`)
      continue
    }
    if (excludedRegs.has(id)) {
      plan.excluded.registrations.push(id)
      continue
    }
    const customer = relationId(r.customer)
    if (customer && excludedUsers.has(customer)) {
      plan.problems.push(`registration ${id}: linked to an excluded synthetic account but not itself excluded`)
      continue
    }
    if (customer && !includedUids.has(customer)) plan.problems.push(`registration ${id}: customer ${customer} not found among imported users`)
    const code = str(r.registrationCode)
    const fullName = str(r.fullName)
    const mobile = str(r.mobile)
    const city = str(r.city)
    const createdAt = iso(r.createdAt)
    const updatedAt = iso(r.updatedAt) ?? createdAt
    const symptoms = oneOf<EmergencySymptoms>(r.emergencySymptoms, SYMPTOMS)
    const registrationStatus = r.registrationStatus == null || r.registrationStatus === ''
      ? 'completed'
      : oneOf<RegistrationStatus>(r.registrationStatus, REG_STATUS)
    const paymentStatus = r.paymentStatus == null || r.paymentStatus === ''
      ? 'not_required'
      : oneOf<RegistrationPaymentStatus>(r.paymentStatus, REGISTRATION_PAY_STATUS)
    const whatsappMembership = r.whatsappMembership == null || r.whatsappMembership === ''
      ? 'not_confirmed'
      : oneOf<WhatsappMembership>(r.whatsappMembership, MEMBERSHIP)
    if (!code || !fullName || !mobile || !city || !createdAt || !updatedAt || !symptoms) {
      plan.problems.push(`registration ${id}: missing required field(s)`)
      continue
    }
    if (!registrationStatus) plan.problems.push(`registration ${id}: unsupported registrationStatus ${String(r.registrationStatus)}`)
    if (!paymentStatus) plan.problems.push(`registration ${id}: unsupported paymentStatus ${String(r.paymentStatus)}`)
    if (!whatsappMembership) plan.problems.push(`registration ${id}: unsupported whatsappMembership ${String(r.whatsappMembership)}`)
    if (!registrationStatus || !paymentStatus || !whatsappMembership) continue
    if (codes.has(code)) plan.problems.push(`registration ${id}: duplicate registrationCode`)
    codes.add(code)
    if (symptoms !== 'none') plan.warnings.push(`registration ${id}: emergencySymptoms is not "none" (unexpected for stored records)`)
    if (!customer) plan.warnings.push(`registration ${id}: no linked account, customerUid will be null`)
    const email = str(r.email)?.toLowerCase() ?? null
    const main: RegistrationDoc<string> = {
      legacyPayloadId: id,
      registrationCode: code,
      customerUid: customer && includedUids.has(customer) ? customer : null,
      fullName,
      nameLower: fullName.toLowerCase(),
      mobile,
      email,
      emailLower: email,
      city,
      selectedPackageId: relationId(r.selectedPackage),
      packageName: str(r.packageName),
      amount: num(r.amount),
      registrationStatus,
      paymentStatus,
      whatsappConsent: bool(r.whatsappConsent),
      whatsappConsentAt: iso(r.whatsappConsentAt),
      whatsappConsentWithdrawnAt: iso(r.whatsappConsentWithdrawnAt),
      whatsappInvitationOffered: bool(r.whatsappInvitationOffered),
      whatsappMembership,
      gatewayOrderId: str(r.gatewayOrderId),
      gatewayPaymentId: str(r.gatewayPaymentId),
      paidAt: iso(r.paidAt),
      createdAt,
      updatedAt,
    }
    add(`registrations/${id}`, 'registrations', id, main as Row)
    const priv: RegistrationPrivateDoc<string> = {
      medicalClearance: bool(r.medicalClearance),
      emergencySymptoms: symptoms,
      privacyConsent: bool(r.privacyConsent),
      consentRecordedAt: createdAt,
    }
    if (!priv.medicalClearance || !priv.privacyConsent) plan.warnings.push(`registration ${id}: consent flags are not both true`)
    add(`registrations/${id}/private/medical`, 'registrations/private', id, priv as Row)
  }

  // Class packages and payments (currently empty, but handled so the script stays correct)
  for (const p of b.classPackages) {
    const id = str(p.id)
    const name = str(p.name)
    const description = str(p.description)
    const duration = str(p.duration)
    const price = num(p.price)
    const createdAt = iso(p.createdAt)
    if (!id || !name || !description || !duration || price === null || !createdAt) {
      plan.problems.push(`classPackage ${id ?? '?'}: missing required field(s)`)
      continue
    }
    const data: ClassPackageDoc<string> = {
      legacyPayloadId: id, name, description, price, duration,
      timing: str(p.timing), active: p.active !== false, createdAt, updatedAt: iso(p.updatedAt) ?? createdAt,
    }
    add(`classPackages/${id}`, 'classPackages', id, data as Row)
  }
  const importedRegIds = new Set(plan.docs.filter((d) => d.collection === 'registrations').map((d) => d.legacyId))
  for (const p of b.payments) {
    const id = str(p.id)
    const registrationId = str(p.registration)
    const gatewayOrderId = str(p.gatewayOrderId)
    const amount = num(p.amount)
    const createdAt = iso(p.createdAt)
    if (!id || !registrationId || !gatewayOrderId || amount === null || !createdAt) {
      plan.problems.push(`payment ${id ?? '?'}: missing required field(s)`)
      continue
    }
    if (!importedRegIds.has(registrationId)) {
      plan.skipped.payments = (plan.skipped.payments ?? 0) + 1
      plan.warnings.push(`payment ${id}: its registration is not being imported, payment skipped`)
      continue
    }
    const status = oneOf<PaymentStatus>(p.status, PAY_STATUS)
    if (!status) {
      plan.problems.push(`payment ${id}: unsupported or missing status ${String(p.status)}`)
      continue
    }
    const data: PaymentDoc<string> = {
      legacyPayloadId: id, registrationId, gatewayOrderId, gatewayPaymentId: str(p.gatewayPaymentId),
      amount, currency: str(p.currency) ?? 'INR', status,
      signatureVerified: bool(p.signatureVerified), providerEventId: str(p.providerEventId),
      createdAt, updatedAt: iso(p.updatedAt) ?? createdAt,
    }
    add(`payments/${id}`, 'payments', id, data as Row)
  }

  // Site settings (values copied exactly as stored; nothing is invented)
  const s = b.siteSettings
  const settings: SiteSettingsDoc<string> = {
    trainerName: str(s.trainerName),
    trainerPhone: str(s.trainerPhone),
    websiteNotice: str(s.websiteNotice),
    updatedAt: iso(s.updatedAt), // preserved as null when absent in the source
  }
  if (!iso(s.updatedAt)) plan.warnings.push('siteSettings: source has no updatedAt; stored as null (import time is recorded in migration.importedAt)')
  add('siteSettings/public', 'siteSettings', 'site-settings', settings as Row)

  // Referential check: package references
  const pkgIds = new Set(b.classPackages.map((p) => str(p.id)))
  for (const d of plan.docs.filter((x) => x.collection === 'registrations')) {
    const pkg = d.data.selectedPackageId
    if (typeof pkg === 'string' && !pkgIds.has(pkg)) plan.problems.push(`registration ${d.legacyId}: unknown class package ${pkg}`)
  }
  return plan
}

// ---------- reporting (no personal data) ----------
function digest(docs: PlannedDoc[]) {
  return sha256(docs.map((d) => `${d.path}:${d.contentHash}`).sort().join('\n'))
}

export function buildReport(mode: string, dir: string, b: ReturnType<typeof loadBackup>, plan: Plan) {
  const byCollection: Record<string, { count: number; digest: string }> = {}
  for (const c of new Set(plan.docs.map((d) => d.collection))) {
    const subset = plan.docs.filter((d) => d.collection === c)
    byCollection[c] = { count: subset.length, digest: digest(subset) }
  }
  return {
    mode,
    generatedAt: new Date().toISOString(),
    project: PROJECT_ID,
    database: DATABASE_ID,
    region: FIRESTORE_REGION,
    backupDir: path.basename(dir),
    sourceIntegrity: {
      manifestChecksMismatched: b.manifestMismatches,
      manifestOk: b.manifestMismatches.length === 0,
      exclusionsFileSha256: b.exclusionsFileHash,
      sourceFileSha256: b.fileHashes,
    },
    counts: {
      source: plan.source,
      excluded: { users: plan.excluded.users.length, registrations: plan.excluded.registrations.length },
      excludedIds: plan.excluded,
      plannedAuthUsers: plan.authUsers.length,
      plannedAdminClaims: plan.authUsers.filter((u) => u.admin).length,
      plannedDocuments: plan.docs.length,
      byCollection,
      skipped: plan.skipped,
    },
    plannedDocumentChecksums: plan.docs.map((d) => ({ path: d.path, sha256: d.contentHash })),
    passwordHandling: 'Payload hashes and salts are NOT imported. Accounts are created without passwords; users set one via the password-reset flow.',
    problems: plan.problems,
    warnings: plan.warnings,
    ok: plan.problems.length === 0 && b.manifestMismatches.length === 0,
  }
}

function writeReport(dir: string, name: string, report: unknown) {
  const out = path.join(path.dirname(dir), 'reports')
  mkdirSync(out, { recursive: true, mode: 0o700 })
  const file = path.join(out, `${name}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  writeFileSync(file, JSON.stringify(report, null, 2), { mode: 0o600 })
  return file
}

// ---------- Firebase (only loaded for --execute / --verify) ----------
async function connect() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set.')
  const sa = JSON.parse(raw) as { project_id?: string; client_email?: string; private_key?: string }
  if (sa.project_id !== PROJECT_ID) throw new Error(`Service account belongs to a different project than "${PROJECT_ID}". Aborting.`)
  if (!sa.client_email || !sa.private_key) throw new Error('Service account JSON is missing client_email or private_key.')
  const { cert, getApps, initializeApp } = await import('firebase-admin/app')
  const { getAuth } = await import('firebase-admin/auth')
  const { Timestamp, getFirestore } = await import('firebase-admin/firestore')
  if (!getApps().length) {
    initializeApp({
      credential: cert({ projectId: sa.project_id, clientEmail: sa.client_email, privateKey: (sa.private_key ?? '').replace(/\\n/g, '\n') }),
    })
  }
  return { auth: getAuth(), db: getFirestore(DATABASE_ID), Timestamp }
}

type Connection = Awaited<ReturnType<typeof connect>>

function toFirestore(data: Row, Timestamp: Connection['Timestamp']): Row {
  const out: Row = {}
  for (const [k, v] of Object.entries(data)) {
    out[k] = TIMESTAMP_KEYS.has(k) && typeof v === 'string' ? Timestamp.fromDate(new Date(v)) : v
  }
  return out
}

async function execute(plan: Plan, runId: string) {
  const { auth, db, Timestamp } = await connect()
  const result = { auth: { created: 0, existing: 0, claimsSet: 0, conflicts: [] as string[] }, docs: { created: 0, skippedIdentical: 0, conflicts: [] as string[] } }

  for (const u of plan.authUsers) {
    let existing = await auth.getUser(u.uid).catch(() => null)
    if (!existing) {
      const byEmail = await auth.getUserByEmail(u.email).catch(() => null)
      if (byEmail) {
        result.auth.conflicts.push(`${u.uid}: email already used by a different Auth uid`)
        continue
      }
      // No password: the user sets one through the password-reset flow.
      existing = await auth.createUser({ uid: u.uid, email: u.email, displayName: u.displayName ?? undefined, emailVerified: false })
      result.auth.created++
    } else {
      if ((existing.email ?? '').toLowerCase() !== u.email) {
        result.auth.conflicts.push(`${u.uid}: existing Auth user has a different email`)
        continue
      }
      result.auth.existing++
    }
    if (u.admin && existing.customClaims?.admin !== true) {
      await auth.setCustomUserClaims(u.uid, { ...(existing.customClaims ?? {}), admin: true })
      result.auth.claimsSet++
    }
  }

  if (result.auth.conflicts.length) {
    return result // Do not write Firestore records when an Auth identity conflict exists.
  }

  const importedAt = Timestamp.now()
  for (const d of plan.docs) {
    const ref = db.doc(d.path)
    const payload = { ...toFirestore(d.data, Timestamp), migration: { source: 'payload', legacyId: d.legacyId, contentHash: d.contentHash, importedAt } }
    try {
      await ref.create(payload) // fails if the document already exists: never overwrites
      result.docs.created++
    } catch (error) {
      if ((error as { code?: number }).code !== 6) throw error // 6 = ALREADY_EXISTS
      const snap = await ref.get()
      if ((snap.data()?.migration as { contentHash?: string } | undefined)?.contentHash === d.contentHash) result.docs.skippedIdentical++
      else result.docs.conflicts.push(`${d.path}: exists with different content, left untouched`)
    }
  }
  await db.doc(`migrationRuns/${runId}`).create({
    runId, startedAt: importedAt, source: 'payload', plannedDocuments: plan.docs.length, plannedAuthUsers: plan.authUsers.length,
    result: { created: result.docs.created, skippedIdentical: result.docs.skippedIdentical, authCreated: result.auth.created },
  }).catch(() => undefined)
  return result
}

async function verifyRemote(plan: Plan) {
  const { auth, db } = await connect()
  const mismatches: string[] = []
  const counts: Record<string, { expected: number; found: number }> = {}
  for (const d of plan.docs) {
    const c = (counts[d.collection] ??= { expected: 0, found: 0 })
    c.expected++
    const snap = await db.doc(d.path).get()
    if (!snap.exists) { mismatches.push(`${d.path}: missing`); continue }
    c.found++
    if ((snap.data()?.migration as { contentHash?: string } | undefined)?.contentHash !== d.contentHash) mismatches.push(`${d.path}: content hash differs`)
  }
  for (const u of plan.authUsers) {
    const found = await auth.getUser(u.uid).catch(() => null)
    if (!found) mismatches.push(`auth ${u.uid}: missing`)
    else if (u.admin && found.customClaims?.admin !== true) mismatches.push(`auth ${u.uid}: admin claim missing`)
    else if (!u.admin && found.customClaims?.admin === true) mismatches.push(`auth ${u.uid}: unexpected admin claim`)
  }
  return { counts, mismatches, authUsersExpected: plan.authUsers.length }
}

// ---------- CLI ----------
function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}
const flag = (name: string) => process.argv.includes(`--${name}`)

async function main() {
  const dir = arg('backup')
  if (!dir) throw new Error('--backup <directory> is required.')
  const backup = loadBackup(dir)
  const plan = buildPlan(backup)

  if (flag('execute')) {
    if (arg('confirm-project') !== PROJECT_ID) throw new Error(`Refusing to write: pass --confirm-project ${PROJECT_ID}.`)
    if (arg('confirm-region') !== FIRESTORE_REGION) throw new Error(`Refusing to write: pass --confirm-region ${FIRESTORE_REGION} (the confirmed region of the (default) database).`)
    const pre = buildReport('execute-preflight', dir, backup, plan)
    if (!pre.ok) {
      console.error('Preflight failed. See the dry-run report; nothing was written.')
      writeReport(dir, 'preflight-failed', pre)
      process.exitCode = 1
      return
    }
    const runId = `payload-import-${new Date().toISOString().replace(/[:.]/g, '-')}`
    const written = await execute(plan, runId)
    const verification = await verifyRemote(plan)
    const report = { ...buildReport('execute', dir, backup, plan), confirmedRegion: FIRESTORE_REGION, runId, written, verification }
    console.log('Report:', writeReport(dir, 'execute', report))
    process.exitCode = verification.mismatches.length || written.auth.conflicts.length || written.docs.conflicts.length ? 1 : 0
    return
  }

  if (flag('verify')) {
    const verification = await verifyRemote(plan)
    const report = buildReport('verify', dir, backup, plan)
    console.log('Report:', writeReport(dir, 'verify', { ...report, verification }))
    process.exitCode = verification.mismatches.length || !report.ok ? 1 : 0
    return
  }

  const report = buildReport('dry-run', dir, backup, plan)
  console.log('Dry run complete. No Firebase connection was made.')
  console.log('Report:', writeReport(dir, 'dry-run', report))
  console.log(JSON.stringify({ ok: report.ok, counts: report.counts, problems: report.problems.length, warnings: report.warnings.length }, null, 2))
  process.exitCode = report.ok ? 0 : 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
