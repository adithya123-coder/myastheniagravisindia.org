import { redirect } from 'next/navigation'
import type { Registration } from '@/lib/app-types'
import { getDB } from '@/lib/admin-data'
import { SignOutButton } from '@/components/SignOutButton'
import { WhatsAppConsentManager } from '@/components/account/WhatsAppConsentManager'
import { WHATSAPP_COMMUNITY_URL } from '@/lib/registration-config'
import { ADMIN_EMAIL } from '@/lib/admin-config'
import { appAuth } from '@/lib/app-auth'

export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const user = await appAuth.getUser()
  if (!user) redirect('/login')
  if (user.role === 'admin' && user.email.toLowerCase() === ADMIN_EMAIL) {
    redirect('/api/admin/continue')
  }

  // This server-side query is constrained to the authenticated account ID.
  // The Firebase adapter also enforces ownership independently of this filter.
  const historyResult = await (await getDB()).find({
    collection: 'registrations',
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  const history = historyResult.docs as Registration[]
  const consentItems = history
    .filter((r) => typeof r.registrationCode === 'string' && r.registrationCode.length > 0)
    .map((r) => ({
      registrationCode: r.registrationCode as string,
      packageName: r.packageName ?? null,
      createdAt: r.createdAt ?? null,
      whatsappConsent: r.whatsappConsent === true,
      whatsappConsentAt: r.whatsappConsentAt ?? null,
      registrationStatus: r.registrationStatus ?? 'completed',
    }))

  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#dce8dc] px-5 py-16">
      <div className="soft-panel w-full max-w-2xl !p-8 text-center">
        <p className="eyebrow">Signed in</p>
        <h1 className="mt-4 font-serif text-4xl text-[#284c3c]">
          Welcome{user.name ? `, ${user.name}` : ''}
        </h1>
        <p className="mt-3 text-sm text-[#5d6b63]">{user.email}</p>
        <WhatsAppConsentManager registrations={consentItems} communityUrl={WHATSAPP_COMMUNITY_URL} />
        <div className="mt-7"><SignOutButton /></div>
      </div>
    </main>
  )
}
