# Registration without payment and WhatsApp preferences

- New registrations are stored in Firestore and use `paymentStatus: not_required`.
- WhatsApp joining is optional. The invitation is made available only after the participant gives the explicit group-privacy consent.
- Consent changes are submitted to `POST /api/account/whatsapp-consent`; the server checks request origin, the authenticated Firebase account and registration ownership.
- Giving consent records the timestamp and offers the invitation. Withdrawing consent clears the active timestamp and records the withdrawal. Consent never changes membership status.
- A repeat for the same customer and package within ten minutes reuses the existing registration; later submissions create another record.
- Membership is confirmed manually by an administrator. Clicking the invitation does not prove someone joined.
- Other WhatsApp group members may see a participant's phone number and WhatsApp profile information; this is explained before consent.

## Verification before release

- `pnpm test` runs local unit checks.
- `pnpm test:emulator` runs Firebase Auth and Firestore Rules tests with the Firebase Emulator Suite (Java and Firebase CLI required).
- `pnpm test:routes` is intended to run inside `firebase emulators:exec` after installing dependencies and configuring the local emulator.
- Verify both consent grant and withdrawal, cross-account denial, admin-only membership confirmation, and medical-data export permissions.
