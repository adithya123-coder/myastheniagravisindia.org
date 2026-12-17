# Firebase + Vercel production setup

The application runtime is now Firebase Auth + Firestore. Payload and Figma Make are not runtime dependencies in this source tree.

Firebase project: `steady-within`  
Firestore database: `(default)`, Native mode, `asia-south1` (Mumbai).

## 1. Configure Firebase Authentication

1. Open Firebase Console → Authentication → Sign-in method.
2. Enable **Email/Password**.
3. Under Authentication → Settings → Authorized domains, add the production domain and the Vercel Preview domain(s) you intend to use.
4. In Authentication → Templates, configure the password reset action URL to `https://YOUR_DOMAIN/reset-password`.
5. Create or verify the one approved administrator account `myastheniagravisindia@gmail.com`.

## 2. Configure server-side Firebase Admin credentials

1. Create a dedicated Google Cloud service account for this application. Grant only the permissions required for Firebase Authentication user management and Firestore access.
2. Generate a JSON key and store the complete JSON in Vercel as `FIREBASE_SERVICE_ACCOUNT`.
3. Mark the variable **Sensitive** and scope it only to the intended Vercel environments.
4. Never commit the key, place it in a `NEXT_PUBLIC_*` variable, upload it to GitHub, or paste it into chat.

The Firebase Auth Web API key is intentionally public; set it as `NEXT_PUBLIC_FIREBASE_API_KEY`. The service account is the actual server-side secret.

## 3. Vercel environment variables

| Variable | Scope | Purpose |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | Server-only, Sensitive | Firebase Admin SDK credential JSON |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public | Firebase Auth REST API key for sign-in and reset flows |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical production URL, including `https://` |

No `AUTH_PROVIDER`, `PAYLOAD_SECRET`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PAYMENTS_ENABLED`, `FIGMA_*`, or Payload variables are required by the independent runtime. The approved administrator email is fixed in server-side configuration.

## 4. Grant the administrator claim

After the admin Auth user exists and its email is verified, run locally from a trusted machine with the service account available as an environment variable:

```bash
node scripts/set-admin.mjs myastheniagravisindia@gmail.com --confirm
```

The script checks the exact allowlisted email, verifies that the account is enabled and email-verified, sets the `admin` custom claim, then revokes existing refresh tokens. The administrator must sign in again.

Do not grant the admin claim from a browser or accept a caller-supplied UID.

## 5. Firestore rules and App Check

All application writes are performed in authenticated Next.js server routes using Firebase Admin SDK. Client SDK writes are denied by `firebase/firestore.rules`. Owners can read only their own registrations. Medical/safety records under `registrations/{id}/private/medical` are admin-only.

Before deploying rules, run the emulator tests. Enable Firebase App Check for the web app and monitor enforcement before switching it to enforced mode.

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
```

For Firestore rules tests, install Java and Firebase CLI, then run:

```bash
pnpm test:emulator
```

## 6. Vercel project settings

- Framework preset: **Next.js**
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm build`
- Node.js: **24.x** (match `.mise.toml` and `package.json`)
- Add environment variables to Production and Preview deliberately; Preview deployments should be protected because the project may connect to real customer records.
- Add the production hostname to Firebase Authentication authorized domains.
- Set `NEXT_PUBLIC_SITE_URL` to the final production URL.

## 7. Legacy data migration is a separate cutover

The source ZIP does not contain the encrypted Payload export. Do not create replacement/empty users or overwrite Firestore records. Recover the original encrypted export from the old workspace, decrypt it locally using the matching private key, verify every manifest SHA-256 checksum, run the migration planner in dry-run mode, review the report, and only then run the importer with its explicit project/region confirmation flags.

Legacy Payload password hashes are not imported. The migration process must create Firebase Auth accounts with a temporary/reset path; users will need to set new passwords. Preserve the old backup until the imported document counts and private medical record counts reconcile.
