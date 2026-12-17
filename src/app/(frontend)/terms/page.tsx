import { pageMetadata } from '@/lib/seo'
import { PolicyPage } from '@/components/PolicyPage'

export default function TermsPage() {
  return (
    <PolicyPage
      eyebrow="Class participation"
      title="Terms of Use"
      intro="These terms set clear expectations for website use, class participation, safety, and payment."
    >
      <h2>Eligibility and medical clearance</h2>
      <p>
        Participants must discuss exercise suitability with their treating neurologist and obtain
        appropriate clearance before joining. Registration may be paused when urgent symptoms or
        missing clearance are reported.
      </p>
      <h2>Nature of classes</h2>
      <p>
        Classes provide supportive physical activity. They are not medical diagnosis or treatment
        and do not replace neurology care, prescribed medicines, or physiotherapy.
      </p>
      <h2>Participant responsibility</h2>
      <p>
        Share relevant changes in your ability to participate, follow safety instructions, take
        breaks, and stop when weakness, breathing difficulty, pain, dizziness, or unusual fatigue
        occurs. Never exercise through worsening weakness.
      </p>
      <h2>Packages and payments</h2>
      <p>
        Only packages, prices, and timings displayed at checkout are offered. Registration is
        confirmed only after payment is verified by the server. A return from the payment
        application alone is not confirmation.
      </p>
      <h2>Website information</h2>
      <p>
        Educational content is general and may not apply to an individual. Do not use it to
        self-diagnose or change treatment.
      </p>
    </PolicyPage>
  )
}

export const metadata = pageMetadata('/terms', 'Terms and Conditions | Steady Within', 'The terms that apply to using Steady Within and joining its classes.')
