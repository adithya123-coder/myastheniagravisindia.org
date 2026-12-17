import { pageMetadata } from '@/lib/seo'
import { PolicyPage } from '@/components/PolicyPage'

export default function MedicalDisclaimerPage() {
  return (
    <PolicyPage
      eyebrow="Please read carefully"
      title="Medical Disclaimer"
      intro="The information and classes described here support awareness and wellbeing; they do not provide medical care."
    >
      <h2>Educational information only</h2>
      <p>
        This website does not diagnose Myasthenia Gravis or any other condition. Symptoms such as
        drooping eyelids, double vision, swallowing difficulty, and weakness can have different
        causes and require qualified medical assessment.
      </p>
      <h2>Not a cure or replacement</h2>
      <p>
        Yoga and exercise do not cure MG, reverse the autoimmune process, eliminate antibodies, or
        replace medicines, physiotherapy, or specialist treatment.
      </p>
      <h2>Individual medical advice</h2>
      <p>
        Only your treating healthcare professionals can advise whether, when, and how you should
        exercise. Sessions must be adapted to your current ability and medical guidance.
      </p>
      <h2>Emergencies</h2>
      <p>
        <strong>
          Breathing difficulties or severe swallowing problems require immediate medical attention.
          Call 112 in India.
        </strong>{' '}
        Do not wait for a class, message reply, or online response.
      </p>
    </PolicyPage>
  )
}

export const metadata = pageMetadata('/medical-disclaimer', 'Medical Disclaimer | Steady Within', 'Important medical information to read before joining Steady Within classes.')
