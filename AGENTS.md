# Steady Within project instructions

This repository is the independent Next.js + Firebase version of Steady Within. Do not reconnect it to Figma Make or Payload.

## Non-negotiable frontend constraint

Preserve the existing frontend. Do not redesign or rewrite page markup, visible text, colors, typography, spacing, component layout, animations, imagery, or responsive behavior. Keep frontend changes to the smallest strictly necessary backend wiring or type imports. Do not change the visual appearance to solve an API or database problem.

## Architecture

- Next.js App Router runs on Vercel.
- Firebase Authentication (email/password) owns customer/admin authentication.
- Firebase Admin SDK owns server-side Firestore reads and writes. Never ship service-account credentials to the browser.
- Firestore client writes are denied by `firebase/firestore.rules`; all writes go through validated Next.js route handlers.
- Admin authorization is verified server-side using the Firebase custom claim plus the exact approved, email-verified admin address. Never trust an email or role supplied by the browser.
- Medical/safety data lives in `registrations/{id}/private/medical` and is admin-only. Do not return it in normal customer registration reads.
- Online payments are intentionally disabled. Do not re-enable Razorpay without explicit product approval.
- WhatsApp invitation is optional and only shown after explicit privacy consent; clicking it does not confirm membership.

## Security and data integrity

- Validate and allowlist every API input. Enforce same-origin checks on state-changing routes. Verify session cookies server-side.
- Take owner IDs from the verified session, never from the request body.
- Never expose `.env*`, service account JSON, private keys, passwords or encrypted backup contents in source control, logs, docs or generated archives.
- The original Payload export is a separate data-migration input; do not invent, empty-seed or overwrite customer records. Importer is dry-run-first, checksum-verified and requires explicit project/region flags.
- Keep the backup until users, registrations, payments and private medical record counts are reconciled.

## Toolchain and release

- Node.js 24.22.3; pnpm 10.34.3 (see `.mise.toml`).
- Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm typecheck`, Firebase Emulator tests and `pnpm build` before release.
- Deploy Firestore rules/indexes explicitly with `pnpm firebase:deploy-rules` after emulator verification.
- Use Vercel Preview before Production. Preview deployments must be protected because they can connect to real Firebase records.
- Do not claim a build, test, migration or deployment succeeded unless it was actually run and verified.
