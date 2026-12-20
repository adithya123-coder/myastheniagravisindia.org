'use client'

import { useRouter } from 'next/navigation'

export function SignOutButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      className="button button-secondary mt-8 w-full"
      onClick={async () => {
        await fetch('/api/account/logout', { method: 'POST' })
        router.push('/login')
        router.refresh()
      }}
    >
      Sign out
    </button>
  )
}
