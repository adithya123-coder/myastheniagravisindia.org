# Independent deployment checklist

## Local verification
1. Use Node 24.x and pnpm 10.x as pinned in `.mise.toml`.
2. Install with `pnpm install --frozen-lockfile`.
3. Run `pnpm typecheck` and `pnpm test`.
4. Run Firestore rules tests using the emulator (see `firebase/VERCEL-SETUP.md`).
5. Configure Firebase variables locally using `.env.local`; never commit this file.

## Firebase cutover
1. Enable Firebase Email/Password and add the intended domains to Authorized Domains.
2. Create/verify the approved admin account and set its server-side custom claim.
3. Recover and verify the encrypted legacy Payload backup before importing any historical users, registrations, package, payment, or private medical data.
4. Run the migration script in dry-run mode, resolve every problem, then execute with explicit project and region confirmation.
5. Reconcile users, registrations, packages, payment history, and private medical documents by counts and checksums. Do not import old password hashes.
6. Deploy Firestore rules and turn on App Check after emulator verification.

## Vercel cutover
1. Connect the existing Vercel project to the Git repository containing this independent source.
2. Set Node.js to 24.x, Install Command `pnpm install --frozen-lockfile`, Build Command `pnpm build`.
3. Add `FIREBASE_SERVICE_ACCOUNT` as a Sensitive server-only variable. Add `NEXT_PUBLIC_FIREBASE_API_KEY` and `NEXT_PUBLIC_SITE_URL` for the required environments.
4. Protect Preview deployments; never run data imports from Preview.
5. Add the production domain to Firebase Authorized Domains.
6. Deploy to Preview first, test customer login/signup/reset, registration, admin access, all dashboard pages, exports, and logout; only then promote to Production.
7. Confirm the public homepage and class pages render unchanged and that private pages/API responses are not cached or indexed.

## Release status

The independent application source is prepared, but this is not a production deployment. The local workspace did not have the required Node 24.22.3/pnpm 10.34.3 toolchain, installed dependencies or Firebase emulator, so a clean install, full TypeScript check, Next.js production build and emulator tests remain release gates. The latest unit tests pass, and the TypeScript syntax scan completed without errors.

## Not yet complete from this repository alone
- No Vercel deployment or Firebase console change is made by the source package.
- The encrypted legacy Payload export is not in the ZIP; do not cut over historical data until it has been recovered and verified.
