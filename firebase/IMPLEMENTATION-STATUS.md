# Independent Firebase application status

**Source migration implemented; production release is not yet verified or deployed.**

## Implemented in this source ZIP

- Removed runtime dependence on Figma Make and Payload: no `@payloadcms/*`, `payload`, Payload route group, Figma loader, Figma Next config wrapper or Figma asset proxy remains in the application source.
- Firebase Auth email/password sign-in, signup, password reset, logout and short-lived HTTP-only session cookie.
- Firebase custom-claim administrator check; only the allowlisted and email-verified admin account is accepted by the application.
- Firestore-backed profile, package, registration, payment-history read-only compatibility, admin dashboard/report and export operations.
- Registration writes are server-side, with owner UID and email taken from the verified Firebase session. The submitted medical-clearance, emergency-symptom and privacy-consent values are stored in a separate admin-only document; they are not fabricated as defaults.
- WhatsApp consent is participant-owned and can be withdrawn; invitation click never marks membership as confirmed.
- Payment endpoints return HTTP 503 and new registrations use `paymentStatus: not_required`.
- Temporary backup download endpoint removed.
- Vercel Next.js build configuration and environment setup instructions.

## Verification performed in this workspace

- Node unit checks: 8/8 tests pass for migration planning, origin validation, Firestore filter semantics and admin provisioning guard using Node 22's experimental TypeScript stripping flag.
- TypeScript transpile/syntax scan: 83 `.ts`/`.tsx` files scanned with zero syntax errors. This is not a substitute for `tsc --noEmit`.
- Source scan confirms Payload/Figma package imports and runtime route/config files are absent.
- `package.json` and the pnpm lockfile root importer were reconciled and checked for matching dependency specifiers.
- Frontend preservation comparison against the input ZIP confirms the global stylesheet, public image assets and component files are byte-identical. The three page-module changes are limited to helper/type imports; API routes were changed for Firebase server integration.

## Not verified / not completed

- The workspace has Node 22.16.0, but `.mise.toml` and `package.json` require Node 24.22.3. Dependencies are not installed; `next typegen`, `tsc`, full `next build`, and emulator-driven route/rules suites have not been run after the migration.
- Network access to the npm registry is unavailable in this workspace, so pnpm could not be installed and a clean package install could not be performed.
- Firebase Auth email/password provider, production authorized domains, Firestore rules/index deployment, App Check and the admin custom claim have not been verified in the live Firebase project.
- The importer now requires an explicit `IMPORT-EXCLUSIONS.json` and SHA-256 manifest entries for all required export files; unknown historical payment states fail closed. The encrypted legacy Payload export is absent. Existing users, registrations and medical documents have not been imported. Do not perform production cutover until the export is recovered, checksum-verified and the importer dry-run is clean.
- The existing Vercel project is not connected to this workspace; no environment variables have been set and no deployment has been run.

## Required release gates

1. Use Node 24.22.3 and pnpm 10.34.3 (`mise install`).
2. Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm typecheck`, route tests and Firestore emulator rules tests.
3. Recover and checksum-verify the original Payload export. Run importer in dry-run mode, reconcile counts, then execute with explicit project and region confirmation.
4. Configure Firebase Auth, service account, authorized domains, admin user claim, Firestore rules/indexes and App Check.
5. Configure Vercel Production and Preview variables as described in `firebase/VERCEL-SETUP.md`. Protect Preview access.
6. Deploy to Vercel Preview first; test login, registration, consent withdrawal, admin dashboard, medical-data access and export. Only then promote to Production.
