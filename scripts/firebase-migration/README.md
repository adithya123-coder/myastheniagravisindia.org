# Payload -> Firebase migration tooling

Nothing here runs automatically. See the header of `import-payload-to-firestore.ts` for usage.
Dry run is the default and never contacts Firebase. Writing requires `--execute`, `--confirm-project`,
`--confirm-region` and `FIREBASE_SERVICE_ACCOUNT` (server-side secret; never commit or share it).
Backups and reports live under `.tmp-backup/` (git-ignored) and contain personal data.


The backup directory must contain `MANIFEST.json`, `IMPORT-EXCLUSIONS.json`, and checksummed copies of `users.json`, `registrations.json`, `class-packages.json`, `payments.json`, and `global-site-settings.json`. The exclusions file must explicitly provide both `confirmedSynthetic.users` and `confirmedSynthetic.registrations` arrays (use empty arrays when there are no exclusions). Missing files, absent checksums, checksum mismatches, unknown registration/payment statuses, and Auth identity conflicts block a safe import; existing Firestore documents are never overwritten.
