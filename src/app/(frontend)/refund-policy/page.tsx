import { pageMetadata } from '@/lib/seo'
import { PolicyPage } from '@/components/PolicyPage'

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      eyebrow="Payments and changes"
      title="Cancellation & Refund Policy"
      intro="Package-specific cancellation terms must be published by the trainer before live enrollment begins."
    >
      <h2>Before payment</h2>
      <p>
        Review the selected package, amount, duration, and timing before continuing to payment. Do
        not pay when you have urgent symptoms or have not discussed exercise suitability with your
        neurologist.
      </p>
      <h2>Cancellation terms</h2>
      <p>
        The trainer must provide the applicable cancellation window, rescheduling rules, and
        eligibility for refunds in the package or onboarding information. We do not invent those
        business terms.
      </p>
      <h2>Payment issues</h2>
      <p>
        If money is debited but confirmation is not shown, do not immediately pay again. Payment
        status must be reconciled against the gateway record. Share your name and available payment
        reference through the official support channel.
      </p>
      <h2>Refund status</h2>
      <p>
        Approved refunds are returned through the payment gateway to the original method where
        supported. Bank and UPI processing times may vary.
      </p>
    </PolicyPage>
  )
}

export const metadata = pageMetadata('/refund-policy', 'Refund Policy | Steady Within', 'Refund and cancellation terms for Steady Within classes.')
