import { redirect } from 'next/navigation'
import { AdminLoginForm } from '@/components/AdminLoginForm'
import { getAdmin } from '@/lib/admin-auth'

export default async function AdminAccessPage() {
  const admin = await getAdmin()

  if (admin) {
    redirect('/admin-dashboard')
  }

  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#dce8dc] px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <p className="eyebrow">Restricted Area</p>
          <h1 className="mt-4 font-serif text-5xl tracking-tight text-[#284c3c]">
            Admin Access
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#5d6b63]">
            Sign in with the approved administrator account to manage Steady Within.
          </p>
        </div>

        <AdminLoginForm />
      </div>
    </main>
  )
}