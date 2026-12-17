import { pageMetadata } from '@/lib/seo'
import { redirect } from 'next/navigation'

import { RegistrationForm } from '@/components/RegistrationForm'
import { appAuth } from '@/lib/app-auth'

export const dynamic = 'force-dynamic'

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string }>
}) {
  // Server-side gate: signed-out visitors are sent to /login and returned here afterwards.
  const user = await appAuth.getUser()
  if (!user) {
    const { package: pkg } = await searchParams
    const target = pkg ? `/register?package=${encodeURIComponent(pkg)}` : '/register'
    redirect(`/login?next=${encodeURIComponent(target)}`)
  }
  const account = user as typeof user & { mobile?: string | null }

  return (
    <main className="bg-[#f8f7f2]">
      <section className="page-hero !pb-10">
        <div className="mx-auto max-w-[850px] px-5 text-center lg:px-8">
          <p className="eyebrow">Safe, simple registration</p>
          <h1 className="page-title mt-5">Begin with the information your safety depends on.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#5b6861]">
            We collect only the details needed for class enrollment and medical-suitability confirmation.
            We do not request prescriptions or medical reports.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[850px] px-5 pb-20 lg:px-8">
        <RegistrationForm
          initial={{
            fullName: account.name ?? '',
            email: account.email,
            mobile: account.mobile ?? '',
          }}
        />
      </section>
    </main>
  )
}

export const metadata = {
  ...pageMetadata('/register', 'Class Registration | Steady Within', 'Register for a Steady Within supervised gentle movement class.'),
  alternates: undefined,
  robots: { index: false, follow: false },
}
