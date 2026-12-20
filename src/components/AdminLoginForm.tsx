'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export function AdminLoginForm() {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')

    const form = new FormData(event.currentTarget)

    try {
      const response = await fetch('/api/admin/access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
        }),
      })

      const result = (await response.json()) as {
        error?: string
        redirect?: string
      }

      if (!response.ok || result.redirect !== '/admin-dashboard') {
        setMessage(result.error ?? 'Administrator sign-in failed.')
        return
      }

      router.replace('/admin-dashboard')
      router.refresh()
    } catch {
      setMessage('Unable to reach the server. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="soft-panel !p-6 sm:!p-8">
      <h2 className="mb-6 font-serif text-2xl text-[#284c3c]">
        Administrator Sign In
      </h2>

      <div className="grid gap-5">
        <label className="field">
          <span>Administrator Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
      </div>

      {message && (
        <p role="alert" className="mt-4 text-sm leading-6 text-[#8f332b]">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="button button-primary mt-6 w-full"
      >
        {busy ? 'Signing in...' : 'Access Admin Dashboard'}
      </button>
    </form>
  )
}