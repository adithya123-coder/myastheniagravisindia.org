'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type SignOutButtonProps = {
  endpoint?: string
  className?: string
  onSignedOut?: () => void
}

export function SignOutButton({
  endpoint = '/api/account/logout',
  className = 'button button-secondary mt-8 w-full',
  onSignedOut,
}: SignOutButtonProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSignOut() {
    if (busy) return

    setBusy(true)
    setError('')

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error('Sign out failed.')
      }

      onSignedOut?.()
      router.replace('/')
      router.refresh()
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={handleSignOut}
        className={className}
      >
        {busy ? 'Signing out...' : 'Sign Out'}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#8f332b]">
          {error}
        </p>
      )}
    </>
  )
}