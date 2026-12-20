'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'

type Mode = 'login' | 'signup' | 'forgot'

const copy: Record<Mode, { button: string; busy: string }> = {
  login: { button: 'Sign In', busy: 'Signing in…' },
  signup: { button: 'Create Account', busy: 'Creating account…' },
  forgot: { button: 'Send Reset Link', busy: 'Sending…' },
}

// Only same-site destinations the login flow is meant to return to.
function safeNext(value: string | null) {
  if (!value || value.includes('\\') || value.startsWith('//')) return null
  return value === '/register' || value.startsWith('/register?') ? value : null
}

export function LoginForm() {
  const router = useRouter()
  const next = safeNext(useSearchParams().get('next'))
  const [mode, setMode] = useState<Mode>('login')
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [busy, setBusy] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setMessage('')
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const form = new FormData(event.currentTarget)
    const endpoint =
      mode === 'login'
        ? '/api/account/login'
        : mode === 'signup'
          ? '/api/account/signup'
          : '/api/account/forgot-password'
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(form)),
      })
      const result = (await response.json()) as {
        error?: string
        message?: string
        redirect?: string
      }
      if (!response.ok) {
        setIsError(true)
        setMessage(result.error ?? 'Something went wrong. Please try again.')
        return
      }
      if (mode === 'forgot') {
        setIsError(false)
        setMessage(result.message ?? 'If an account exists, a reset link has been sent.')
        return
      }
      // Administrators keep their server-chosen dashboard; customers return to their intent.
     // Administrators go to their dashboard.
// Normal customers go directly to class registration.
const destination =
  result.redirect === '/admin-dashboard'
    ? '/admin-dashboard'
    : next ?? '/register'

router.push(destination)
router.refresh()
    } catch {
      setIsError(true)
      setMessage('We could not reach the server. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="soft-panel !p-6 sm:!p-8" key={mode}>
      <h2 className="mb-6 font-serif text-2xl text-[#284c3c]">
        {mode === 'login' && 'Sign in'}
        {mode === 'signup' && 'Create your account'}
        {mode === 'forgot' && 'Reset your password'}
      </h2>

      <div className="grid gap-5">
        {mode === 'signup' && (
          <label className="field">
            <span>Full name</span>
            <input name="name" required minLength={2} autoComplete="name" />
          </label>
        )}
        <label className="field">
          <span>Email address</span>
          <input name="email" type="email" required autoComplete="email" />
        </label>
        {mode !== 'forgot' && (
          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={mode === 'signup' ? 8 : 1}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
            {mode === 'signup' && (
              <small className="mt-2 block text-xs text-[#718078]">At least 8 characters.</small>
            )}
          </label>
        )}
      </div>

      {message && (
        <p
          role="status"
          className={`mt-4 text-sm leading-6 ${isError ? 'text-[#8f332b]' : 'text-[#58665e]'}`}
        >
          {message}
        </p>
      )}

      <button type="submit" disabled={busy} className="button button-primary mt-6 w-full">
        {busy ? copy[mode].busy : copy[mode].button}
      </button>

      <div className="mt-5 flex flex-col items-center gap-3 text-sm font-semibold text-[#284c3c]">
        {mode === 'login' && (
          <>
            <button type="button" onClick={() => switchMode('forgot')}>
              Forgot password?
            </button>
            <button type="button" onClick={() => switchMode('signup')}>
              Create an account
            </button>
          </>
        )}
        {mode !== 'login' && (
          <button type="button" onClick={() => switchMode('login')}>
            Back to sign in
          </button>
        )}
      </div>

      <p className="mt-7 border-t border-[#284c3c]/10 pt-5 text-center text-sm text-[#65736b]">
        New here?{' '}
        <Link href="/register" className="font-bold text-[#284c3c]">
          Register for Classes
        </Link>{' '}
        — no account needed.
      </p>
    </form>
  )
}
