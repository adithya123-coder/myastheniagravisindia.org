import { pageMetadata } from '@/lib/seo'
import Link from 'next/link'

const symptoms = [
  'Drooping of one or both eyelids',
  'Double vision that may come and go',
  'Changes in facial expression or speech',
  'Difficulty chewing or swallowing',
  'Weakness in the neck, arms, hands, or legs',
  'Shortness of breath or reduced breathing strength',
]

export default function AboutMGPage() {
  return (
    <main>
      <section className="page-hero bg-[#dce8dc]">
        <div className="mx-auto max-w-[1050px] px-5 text-center lg:px-8">
          <p className="eyebrow">A clear guide to Myasthenia Gravis</p>
          <h1 className="page-title mx-auto mt-5 max-w-4xl">
            Understanding MG can make daily decisions feel less uncertain.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#536159]">
            Plain-language information for awareness—not a tool for self-diagnosis. Diagnosis and
            treatment must be managed by qualified healthcare professionals.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1050px] px-5 py-14 lg:px-8 lg:py-20">
        <aside className="emergency-banner">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#8f332b] font-bold text-white">
            !
          </div>
          <div>
            <strong>
              Breathing difficulties or severe swallowing problems require immediate medical
              attention.
            </strong>
            <p className="mt-1">Call 112 in India or go to the nearest emergency department.</p>
          </div>
        </aside>

        <section className="info-section">
          <span className="section-number">01</span>
          <div>
            <h2>What is Myasthenia Gravis?</h2>
            <p>
              Myasthenia Gravis is a chronic autoimmune disease. The immune system makes antibodies
              that interfere with signals between nerves and voluntary muscles—the muscles we
              consciously use to move, speak, chew, swallow, and breathe.
            </p>
            <div className="signal-diagram" aria-label="A simplified explanation of MG">
              <div>
                <strong>Nerve</strong>
                <span>sends a movement signal</span>
              </div>
              <span className="diagram-arrow">→</span>
              <div>
                <strong>Neuromuscular junction</strong>
                <span>antibodies disrupt communication</span>
              </div>
              <span className="diagram-arrow">→</span>
              <div>
                <strong>Muscle</strong>
                <span>responds with less strength</span>
              </div>
            </div>
            <p>
              Weakness often becomes more noticeable after activity and improves after rest. The
              pattern and severity vary widely from person to person and from day to day.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">02</span>
          <div>
            <h2>Causes and risk factors</h2>
            <p>
              MG is caused by an abnormal immune response. In many people, antibodies target
              acetylcholine receptors or related proteins such as MuSK, affecting how nerve signals
              reach muscle. The thymus gland may play a role; some people have thymic enlargement or
              a thymoma.
            </p>
            <p>
              MG can occur at any age. It is not caused by a person’s attitude, fitness, or effort.
              Certain medicines, infection, heat, stress, surgery, and lack of rest may worsen
              symptoms in some people. Always review medicines with a qualified clinician.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">03</span>
          <div>
            <h2>How it spreads</h2>
            <div className="fact-callout">
              <strong>MG is not contagious.</strong>
              <p>You cannot catch it through touch, food, air, shared spaces, or close contact.</p>
            </div>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">04</span>
          <div>
            <h2>Symptoms and signs</h2>
            <p>
              Symptoms can fluctuate and may be limited to the eyes or affect several muscle groups.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {symptoms.map((symptom) => (
                <div key={symptom} className="symptom-row">
                  <span>+</span>
                  {symptom}
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm italic text-[#68776f]">
              These symptoms can have many causes. Having one does not mean you have MG.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">05</span>
          <div>
            <h2>Warning signs and urgent care</h2>
            <p>
              Severe breathing weakness, inability to manage saliva, choking, or rapidly worsening
              swallowing may signal a myasthenic crisis. Do not wait for an online appointment or
              class response. Call 112 in India immediately.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">06</span>
          <div>
            <h2>Diagnosis and medical tests</h2>
            <p>
              A neurologist combines medical history and a neurological examination with appropriate
              tests. These may include antibody blood tests, repetitive nerve stimulation,
              single-fibre electromyography, imaging of the chest to assess the thymus, and
              breathing function tests. No single online checklist can confirm MG.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">07</span>
          <div>
            <h2>Treatment and outcomes</h2>
            <p>
              Treatment is individualized and may include medicines that improve nerve-muscle
              communication, immune-modifying treatment, thymectomy in selected cases, or rapid
              treatments such as IVIG or plasma exchange when clinically indicated. Many people can
              manage symptoms effectively with specialist care, though the course varies.
            </p>
            <p>
              Never stop or change prescription medicine because of information on this website.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">08</span>
          <div>
            <h2>Prevention</h2>
            <p>
              There is no proven way to prevent autoimmune MG. With medical guidance, people may
              reduce avoidable symptom aggravation by pacing activity, planning rest, managing heat,
              treating infections promptly, and checking whether new medicines are appropriate.
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-number">09</span>
          <div>
            <h2>Myths vs facts</h2>
            <div className="myth-grid">
              {[
                [
                  'Myth',
                  'MG is contagious.',
                  'Fact',
                  'MG is an autoimmune condition and does not spread between people.',
                ],
                [
                  'Myth',
                  'More effort will overcome weakness.',
                  'Fact',
                  'Pushing through weakness may be unsafe. Rest and individualized pacing matter.',
                ],
                [
                  'Myth',
                  'Yoga can cure MG.',
                  'Fact',
                  'Movement may support wellbeing, but it does not cure MG or replace medical treatment.',
                ],
                [
                  'Myth',
                  'Everyone with MG needs the same routine.',
                  'Fact',
                  'Symptoms fluctuate. Exercise must be discussed with a neurologist and adapted individually.',
                ],
              ].map(([mythLabel, myth, factLabel, fact]) => (
                <article key={myth}>
                  <p className="myth-label">{mythLabel}</p>
                  <h3>{myth}</h3>
                  <p className="fact-label">{factLabel}</p>
                  <p>{fact}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="info-section border-none">
          <span className="section-number">10</span>
          <div>
            <h2>Seeking medical care in India</h2>
            <p>
              Begin with a qualified neurologist through a hospital neurology department, referral
              centre, or established clinic. Keep a current medicine list and note how symptoms
              vary. For an emergency, call 112. For routine questions, contact your treating team
              rather than relying on social media or unverified cure claims.
            </p>
            <Link href="/classes" className="button button-primary mt-7">
              Read our movement safety approach
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}

export const metadata = pageMetadata('/about-mg', 'About Myasthenia Gravis | Steady Within', 'Read about Myasthenia Gravis and MG awareness from Steady Within.')
