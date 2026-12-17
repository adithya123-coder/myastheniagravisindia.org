import Link from 'next/link'

import { ResetPasswordForm } from '@/components/ResetPasswordForm'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; oobCode?: string }>
}) {
  const params = await searchParams
  const token = params.oobCode ?? params.token // oobCode: Firebase action link

  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#dce8dc] px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <p className="eyebrow">Account security</p>
          <h1 className="mt-4 font-serif text-5xl tracking-tight text-[#284c3c]">New password</h1>
        </div>
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="soft-panel text-center text-sm text-[#5d6b63]">
            This reset link is missing or invalid.{' '}
            <Link href="/login" className="font-bold text-[#284c3c]">
              Request a new one
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
