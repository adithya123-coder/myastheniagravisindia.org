# Figma Make and Payload independence audit

This audit describes the source tree in this ZIP, not a deployment or live Firebase project.

## Removed from application runtime

- Figma Make asset proxy and `.figma` build/lifecycle runtime. The site settings JSON is now stored at `src/config/site.json`.
- `@payloadcms/*`, `payload`, Payload collections/globals/configuration, the Payload admin route group, Payload auth helper, and database connector.
- Payload image loader and Payload wrapper from `next.config.ts`.
- Payload-based auth branches. Customer authentication uses Firebase Auth; server-side reads/writes use Firestore via Firebase Admin.
- The temporary admin backup-download route. It exposed a backup retrieval surface and is intentionally absent from deployable source.

## Firebase runtime entry points

- `src/lib/firebase/auth-server.ts`: Firebase Auth REST calls, custom-claim role resolution, customer profiles and password reset.
- `src/lib/firebase/session.ts`: short-lived HTTP-only Firebase session cookie with revocation checks.
- `src/lib/firebase/db.ts`: Firestore-backed compatibility adapter consumed by existing server-rendered admin pages.
- `src/lib/firebase/registrations.ts`: registration creation and participant-owned WhatsApp consent.
- `firebase/firestore.rules`: deny client writes; owner-only profile/registration reads; admin-only medical reads.
- `scripts/firebase-migration/import-payload-to-firestore.ts`: explicit dry-run-first import tool. It is not run automatically.

## Frontend preservation

Page components, page copy, global stylesheet and image assets are retained from the input ZIP. The global stylesheet, all public image assets and component files are byte-identical to the source archive. The three changed page modules are limited to helper/type imports; changes to `/api/*` handlers are backend integrations. The existing JSX markup and visual CSS were not redesigned. See `docs/FRONTEND-PRESERVATION-MANIFEST.json` for a hash-based comparison.

## Remaining release blockers

- The encrypted Payload export and its manifest are not present in this ZIP. Existing live records have not been imported or reconciled.
- Firebase production credentials, Auth settings, rules deployment, App Check, and the admin custom claim require the project owner to configure/verify the Firebase console.
- Vercel environment variables and production deployment require access to the existing Vercel project. No deployment has been performed from this workspace.
- This workspace uses Node 22.16.0 and has no installed dependencies. The project is pinned to Node 24.22.3 / pnpm 10.34.3. A full production build and emulator suite must be run on that toolchain before cutover.
- Firestore adapter performs bounded in-memory filtering for server-rendered admin list/report screens (maximum 20,000 docs per collection read). For growth, replace this compatibility surface with indexed server-side query builders.
- The existing Admin Settings page retains historical frontend copy referring to Make environment variables and `ADMIN_PASSWORD`, per the instruction not to change the frontend. Those references are display-only; the runtime does not use those settings. Firebase custom claims are the actual admin authorization mechanism.
