import { pageMetadata, siteUrl } from '@/lib/seo'
import Image from 'next/image'
import Link from 'next/link'

const classPrinciples = [
  [
    'Supervised sessions',
    'Movement is observed and adjusted rather than followed from a generic routine.',
  ],
  [
    'Rest is part of practice',
    'Planned breaks and symptom-aware pacing are built into every session.',
  ],
  ['Individual adaptation', 'Exercises are modified around day-to-day ability and medical advice.'],
]

export default function HomePage() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Steady Within', url: siteUrl }).replace(/</g, '\\u003c') }} />
      <section className="hero-section">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-12 md:min-h-[680px] md:grid-cols-[0.88fr_1.12fr] md:py-16 lg:px-8">
          <div className="relative z-10 reveal-up">
            <p className="eyebrow">MG-aware guided movement</p>
            <h1 className="mt-5 max-w-xl font-serif text-[clamp(3.3rem,6vw,6.6rem)] leading-[0.9] tracking-[-0.045em] text-[#284c3c]">
              Move Gently.
              <br />
              <span className="italic text-[#70866d]">Live Confidently.</span>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-[#536159] md:text-lg">
              Personalized exercise and yoga guidance for people living with Myasthenia Gravis—at
              your pace, with support that respects changing energy and individual needs.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="button button-primary">
                Register for Classes
              </Link>
              <Link href="/about-mg" className="button button-secondary">
                Understand MG
              </Link>
            </div>
            <p className="mt-6 flex max-w-lg items-start gap-3 text-xs leading-6 text-[#69776f]">
              <span className="mt-2 block size-1.5 shrink-0 rounded-full bg-[#82977b]" />
              Supportive physical activity is not medical treatment and does not replace your
              neurologist, medicines, or physiotherapy.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[650px] image-reveal">
            <div className="relative aspect-[5/6] overflow-hidden rounded-[2rem_2rem_7rem_2rem] md:aspect-[1/1]">
              <Image
                src="/images/guided-movement.png"
                alt="A trainer gently guiding a participant through a seated shoulder stretch"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 55vw"
                className="object-cover object-[78%_center]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#203c31]/20 via-transparent to-transparent" />
            </div>
            <div className="absolute -bottom-5 left-4 max-w-[250px] rounded-2xl border border-white/60 bg-[#f8f7f2]/95 p-4 shadow-[0_18px_50px_rgba(40,76,60,0.15)] backdrop-blur md:-left-8 md:bottom-8">
              <p className="text-xs font-bold tracking-[0.14em] text-[#82977b] uppercase">
                Our approach
              </p>
              <p className="mt-2 font-serif text-xl leading-6 text-[#284c3c]">
                “Notice. Adapt. Rest. Begin again.”
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="mx-auto grid max-w-[1100px] gap-10 px-5 md:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <p className="eyebrow">Understanding comes first</p>
            <h2 className="section-title mt-4">
              Living with a condition that can change by the hour
            </h2>
          </div>
          <div className="md:pt-9">
            <p className="body-large">
              Myasthenia Gravis (MG) is a chronic autoimmune disease that affects communication
              between nerves and voluntary muscles. Weakness may increase with activity and improve
              with rest—but every person’s pattern is different.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {['Not contagious', 'Not caused by laziness', 'Requires medical care'].map((item) => (
                <div
                  key={item}
                  className="border-t border-[#284c3c]/20 pt-4 text-sm font-semibold text-[#385044]"
                >
                  {item}
                </div>
              ))}
            </div>
            <Link href="/about-mg" className="text-link mt-8 inline-flex">
              Explore the MG guide <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section bg-[#dce8dc]">
        <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
          <div className="grid items-end gap-6 md:grid-cols-2">
            <div>
              <p className="eyebrow">Designed around the person</p>
              <h2 className="section-title mt-4">Movement without the pressure to push through</h2>
            </div>
            <p className="body-copy md:pb-2">
              Sessions focus on gentle, low-impact movement where suitable. Participants are
              encouraged to speak up, pause, and stop—not exercise through weakness or fatigue.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {classPrinciples.map(([title, copy], index) => (
              <article key={title} className="principle-card">
                <span className="font-serif text-4xl text-[#82977b]">0{index + 1}</span>
                <h3 className="mt-8 font-serif text-2xl text-[#284c3c]">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#59675f]">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-[#f8f7f2]">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 md:grid-cols-2 lg:px-8">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem_5rem_1.5rem_1.5rem]">
            <Image
              src="/images/gentle-class.png"
              alt="A trainer supervising a gentle seated movement class"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="md:pl-8">
            <p className="eyebrow">About your trainer</p>
            <h2 className="section-title mt-4">
              A calm, attentive guide for your movement practice
            </h2>
            <p className="body-copy mt-6">
              Trainer name, photograph, experience, and qualifications will be published only after
              they are supplied and verified. We will never invent medical credentials.
            </p>
            <div className="mt-7 border-l-2 border-[#82977b] pl-5 text-sm leading-7 text-[#57665e]">
              Sessions complement professional medical care. The trainer does not diagnose MG,
              change prescriptions, or replace physiotherapy or neurology care.
            </div>
            <Link href="/classes" className="button button-secondary mt-8">
              How classes work
            </Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 md:py-24 lg:px-8">
        <div className="mx-auto max-w-[1180px] overflow-hidden rounded-[2rem] bg-[#284c3c] px-6 py-14 text-center text-white md:px-12 md:py-20">
          <p className="text-xs font-bold tracking-[0.18em] text-[#c9d9cc] uppercase">
            Take the next gentle step
          </p>
          <h2 className="mx-auto mt-4 max-w-3xl font-serif text-[clamp(2.6rem,5vw,5rem)] leading-[0.98]">
            Ready to begin your guided movement journey?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/70">
            Review the safety check, choose a class package, and complete your registration. No online
            payment is required.
          </p>
          <Link href="/register" className="button mt-8 bg-white text-[#284c3c] hover:bg-[#edf2ec]">
            Join Our Classes
          </Link>
        </div>
      </section>

      <div className="mobile-cta">
        <Link href="/register" className="button button-primary w-full">
          Register for Classes
        </Link>
      </div>
    </main>
  )
}

export const metadata = pageMetadata('/', 'Steady Within | MG-Aware Guided Movement', 'Myasthenia Gravis awareness and supervised gentle movement class registration.')
