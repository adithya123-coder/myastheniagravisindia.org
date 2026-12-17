import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getDB } from '@/lib/admin-data'


export const dynamic = 'force-dynamic'

export default async function RegistrationConfirmedPage({
  params,
}: PageProps<'/registration-confirmed/[code]'>) {
  const { code } = await params
  if (!/^[a-f0-9]{32}$/.test(code)) notFound()

  const payload = await getDB()
  const result = await payload.find({
    collection: 'registrations',
    where: {
      and: [{ registrationCode: { equals: code } }, { paymentStatus: { equals: 'successful' } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  const registration = result.docs[0]
  if (!registration) notFound()

  const settings = await payload.findGlobal({ slug: 'site-settings', overrideAccess: true })
  const trainerPhone = settings.trainerPhone || '703833841'
  const whatsappPhone = trainerPhone.replace(/\D/g, '')
  const canWhatsApp = whatsappPhone.length >= 11 && whatsappPhone.length <= 15
  const whatsappMessage = encodeURIComponent(
    `Hello, I am ${registration.fullName}. My registration ID is ${registration.registrationCode}.`,
  )

  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#dce8dc] px-5 py-16">
      <section className="w-full max-w-2xl overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_80px_rgba(40,76,60,0.13)]">
        <div className="bg-[#284c3c] px-6 py-10 text-center text-white sm:px-10">
          <div className="success-check mx-auto">✓</div>
          <h1 className="mt-5 font-serif text-4xl sm:text-5xl">Your Registration Is Confirmed!</h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/75">
            Thank you for registering. Your payment has been successfully verified.
          </p>
        </div>
        <div className="p-6 sm:p-10">
          <dl className="confirmation-grid">
            <div>
              <dt>Participant</dt>
              <dd>{registration.fullName}</dd>
            </div>
            <div>
              <dt>Registration ID</dt>
              <dd className="break-all">{registration.registrationCode}</dd>
            </div>
            <div>
              <dt>Selected package</dt>
              <dd>{registration.packageName}</dd>
            </div>
            <div>
              <dt>Amount paid</dt>
              <dd>₹{registration.amount?.toLocaleString('en-IN')}</dd>
            </div>
            <div>
              <dt>Payment status</dt>
              <dd className="text-[#2d6a48]">Successful · verified</dd>
            </div>
          </dl>
          <div className="mt-8 rounded-2xl bg-[#f3f1e9] p-5">
            <p className="text-xs font-bold tracking-[0.15em] text-[#7b8e79] uppercase">
              Next step
            </p>
            <p className="mt-3 text-sm leading-7 text-[#506057]">
              Please message the trainer using the contact number below and share your name and
              registration ID to proceed with onboarding.
            </p>
            <p className="mt-4 font-serif text-3xl text-[#284c3c]">{trainerPhone}</p>
            {!canWhatsApp && (
              <p className="mt-3 text-xs leading-5 text-[#8c5d34]">
                WhatsApp is unavailable because the current number appears incomplete. The trainer
                must add the full mobile number, including country code, in admin settings.
              </p>
            )}
          </div>
          {canWhatsApp ? (
            <a
              href={`https://wa.me/${whatsappPhone}?text=${whatsappMessage}`}
              className="button button-primary mt-6 w-full"
              rel="noreferrer"
              target="_blank"
            >
              Message the Trainer on WhatsApp
            </a>
          ) : (
            <button
              className="button mt-6 w-full cursor-not-allowed bg-[#c7d0ca] text-[#5f6d65]"
              disabled
            >
              WhatsApp link awaiting complete number
            </button>
          )}
          <Link href="/" className="mt-5 block text-center text-sm font-semibold text-[#284c3c]">
            Return to home
          </Link>
        </div>
      </section>
    </main>
  )
}
