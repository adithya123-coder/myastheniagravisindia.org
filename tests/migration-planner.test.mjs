import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { buildPlan, loadBackup } from '../scripts/firebase-migration/import-payload-to-firestore.ts'

const user = (id, email, role = undefined) => ({ id, email, role, name: id, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' })
const registration = (overrides = {}) => ({
  id: 'registration-1', registrationCode: 'a'.repeat(32), customer: 'customer-1', fullName: 'Participant',
  mobile: '+919876543210', email: 'participant@example.test', city: 'Visakhapatnam', selectedPackage: null,
  packageName: null, amount: null, registrationStatus: 'completed', paymentStatus: 'not_required',
  emergencySymptoms: 'none', medicalClearance: true, privacyConsent: true, whatsappConsent: true,
  whatsappConsentAt: '2026-03-01T10:00:00.000Z', whatsappConsentWithdrawnAt: null,
  whatsappInvitationOffered: true, whatsappMembership: 'not_confirmed', createdAt: '2026-03-01T10:00:00.000Z',
  updatedAt: '2026-03-01T10:00:00.000Z', ...overrides,
})
const base = (overrides = {}) => ({
  users: [user('admin-1', 'myastheniagravisindia@gmail.com', 'admin'), user('customer-1', 'participant@example.test')],
  registrations: [registration()], classPackages: [], payments: [], siteSettings: {},
  exclusions: { confirmedSynthetic: { users: [], registrations: [] } }, manifestMismatches: [], fileHashes: {}, exclusionsFileHash: 'hash',
  ...overrides,
})

test('preserves no-payment status, consent timestamps and separates medical data', () => {
  const plan = buildPlan(base())
  assert.deepEqual(plan.problems, [])
  const main = plan.docs.find((d) => d.path === 'registrations/registration-1')
  const medical = plan.docs.find((d) => d.path === 'registrations/registration-1/private/medical')
  assert.equal(main.data.paymentStatus, 'not_required')
  assert.equal(main.data.whatsappConsentAt, '2026-03-01T10:00:00.000Z')
  assert.equal(main.data.customerUid, 'customer-1')
  assert.equal('medicalClearance' in main.data, false)
  assert.equal(medical.data.medicalClearance, true)
  assert.equal(medical.data.privacyConsent, true)
})

test('stops rather than rewriting an unknown payment status', () => {
  const plan = buildPlan(base({ registrations: [registration({ paymentStatus: 'awaiting-review' })] }))
  assert.ok(plan.problems.some((item) => item.includes('unsupported paymentStatus')))
  assert.equal(plan.docs.some((d) => d.path === 'registrations/registration-1'), false)
})

test('requires the known synthetic test account and registration to be excluded', () => {
  const data = base({
    users: [...base().users, user('synthetic-1', 'flow.tester@example.com')],
    registrations: [registration(), registration({ id: 'synthetic-registration', email: 'flow.tester@example.com', registrationCode: 'b'.repeat(32) })],
  })
  const plan = buildPlan(data)
  assert.ok(plan.problems.some((item) => item.includes('synthetic flow tester account')))
  assert.ok(plan.problems.some((item) => item.includes('synthetic flow tester registration')))
})


test('legacy backup requires explicit exclusions and verifies every required source checksum', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'steady-within-backup-'))
  try {
    const files = {
      'users.json': '[]',
      'registrations.json': '[]',
      'class-packages.json': '[]',
      'payments.json': '[]',
      'global-site-settings.json': '{}',
    }
    for (const [name, content] of Object.entries(files)) writeFileSync(path.join(dir, name), content)
    const checksums = Object.fromEntries(Object.entries(files).map(([name, content]) => [name, createHash('sha256').update(content).digest('hex')]))
    writeFileSync(path.join(dir, 'MANIFEST.json'), JSON.stringify({ sha256: checksums }))

    assert.throws(() => loadBackup(dir), /IMPORT-EXCLUSIONS\.json is required/)
    writeFileSync(path.join(dir, 'IMPORT-EXCLUSIONS.json'), JSON.stringify({ confirmedSynthetic: { users: [], registrations: [] } }))
    const loaded = loadBackup(dir)
    assert.deepEqual(loaded.manifestMismatches, [])
    assert.equal(loaded.users.length, 0)

    writeFileSync(path.join(dir, 'users.json'), '[{}]')
    const tampered = loadBackup(dir)
    assert.deepEqual(tampered.manifestMismatches, ['users.json'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('refuses to relabel an unknown historical payment status as pending', () => {
  const plan = buildPlan(base({ payments: [{
    id: 'payment-1', registration: 'registration-1', gatewayOrderId: 'order-1', amount: 1500,
    status: 'chargeback', createdAt: '2026-03-01T10:00:00.000Z',
  }] }))
  assert.ok(plan.problems.some((item) => item.includes('unsupported or missing status chargeback')))
  assert.equal(plan.docs.some((d) => d.path === 'payments/payment-1'), false)
})
