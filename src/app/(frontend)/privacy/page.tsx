import { pageMetadata } from '@/lib/seo'
import { PolicyPage } from '@/components/PolicyPage'

export default function PrivacyPage() {
  return (
    <PolicyPage
      eyebrow="Your information"
      title="Privacy Policy"
      intro="We minimize the personal and health-related information collected for class registration and payment."
    >
      <h2>Information we collect</h2>
      <p>
        We collect your name, mobile number, optional email, city, selected class package, and
        limited yes/no safety confirmations. We do not request prescriptions, medical reports,
        detailed diagnoses, or UPI PINs.
      </p>
      <h2>Why we use it</h2>
      <p>
        Information is used to process registration, verify payment, support participant onboarding,
        provide optional email-and-password accounts, send password reset emails you request, and
        maintain required operational records.
      </p>
      <h2>Payment information</h2>
      <p>
        Payments are processed by the configured payment gateway. We retain gateway references and
        payment status, not your UPI PIN or payment password.
      </p>
      <h2>Access and protection</h2>
      <p>
        Participant records are restricted to authorized administrators. Service providers receive
        only information needed to perform their role. The published website should be accessed over
        HTTPS.
      </p>
      <h2>Retention and requests</h2>
      <p>
        Records are retained only as long as necessary for registration, accounting, legal, safety,
        and dispute-resolution purposes. Contact the trainer through the confirmed onboarding
        channel to request access, correction, or deletion where applicable.
      </p>
    </PolicyPage>
  )
}

export const metadata = pageMetadata('/privacy', 'Privacy Policy | Steady Within', 'How Steady Within handles personal and health information.')
