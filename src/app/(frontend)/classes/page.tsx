import { pageMetadata } from '@/lib/seo'
import Image from 'next/image'
import Link from 'next/link'

import { PackageList } from '@/components/PackageList'

export default function ClassesPage() {
  return (
    <main>
      <section className="page-hero bg-[#f8f7f2]">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 md:grid-cols-2 lg:px-8">
          <div>
            <p className="eyebrow">Supportive exercise and yoga</p>
            <h1 className="page-title mt-5">
              A practice built around today’s capacity—not yesterday’s.
            </h1>
            <p className="body-large mt-6">
              Individually adjusted, low-impact movement with attention to fatigue, breathing,
              comfort, and appropriate rest.
            </p>
            <Link href="/register" className="button button-primary mt-8">
              View registration
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem_5rem_2rem_2rem]">
            <Image
              src="/images/gentle-class.png"
              alt="Adults taking part in a supervised seated movement class"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="mx-auto max-w-[1100px] px-5 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            {[
              [
                'Before class',
                'Discuss exercise suitability with your treating neurologist and obtain appropriate medical clearance.',
              ],
              [
                'During class',
                'Use short, individually adjusted movement periods with appropriate breaks. Stop when weakness or fatigue increases.',
              ],
              [
                'After class',
                'Allow recovery time and share any concerning symptom change with your medical team.',
              ],
            ].map(([title, copy], index) => (
              <article key={title} className="border-t-2 border-[#82977b] pt-5">
                <span className="text-xs font-bold tracking-widest text-[#82977b]">
                  0{index + 1}
                </span>
                <h2 className="mt-4 font-serif text-3xl text-[#284c3c]">{title}</h2>
                <p className="mt-3 text-sm leading-7 text-[#5c6962]">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-[#ede5d8]">
        <div className="mx-auto max-w-[1100px] px-5 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow">How sessions work</p>
              <h2 className="section-title mt-4">Attention, adjustment, and recovery</h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {[
                [
                  'Gentle movement',
                  'Low-impact mobility, breathing awareness, and supported yoga where appropriate.',
                ],
                [
                  'Individual attention',
                  'Options are adapted to ability, symptoms, and medical advice.',
                ],
                [
                  'Planned rest',
                  'Breaks are a core part of the session rather than a sign of failure.',
                ],
                [
                  'Clear boundaries',
                  'No universal routine, no exercising through weakness, and no cure claims.',
                ],
              ].map(([title, copy]) => (
                <div key={title} className="rounded-2xl bg-white/65 p-5">
                  <h3 className="font-serif text-2xl text-[#284c3c]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#5f6b64]">{copy}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-[#f8f7f2]">
        <div className="mx-auto max-w-[1100px] px-5 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="eyebrow">Class packages</p>
            <h2 className="section-title mt-4">Choose only from trainer-published options</h2>
            <p className="body-copy mt-5">
              Prices, duration, and timings below come directly from the trainer’s admin settings.
            </p>
          </div>
          <PackageList />
        </div>
      </section>

      <section className="section bg-white">
        <div className="mx-auto max-w-[900px] px-5 text-center lg:px-8">
          <h2 className="section-title">What these classes are—and are not</h2>
          <p className="body-large mt-5">
            Sessions support safe physical activity and wellbeing. They do not reverse MG, eliminate
            antibodies, replace prescription medicines, substitute for physiotherapy, or provide
            medical treatment.
          </p>
          <Link href="/register" className="button button-primary mt-8">
            Register safely
          </Link>
        </div>
      </section>
    </main>
  )
}

export const metadata = pageMetadata('/classes', 'Gentle Movement Classes | Steady Within', 'View Steady Within class packages for supervised, MG-aware gentle movement.')
