import { Suspense } from 'react'

import { LoginForm } from '@/components/LoginForm'

export default function LoginPage() {
  return (
    <main className="grid min-h-[calc(100vh-72px)] place-items-center bg-[#dce8dc] px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <p className="eyebrow">Existing participants</p>
          <h1 className="mt-4 font-serif text-5xl tracking-tight text-[#284c3c]">Welcome back</h1>
          <p className="mt-3 text-sm leading-6 text-[#5d6b63]">
            Sign in with your email and password, or create an account. You do not need an account
            to register for classes.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  )
}
