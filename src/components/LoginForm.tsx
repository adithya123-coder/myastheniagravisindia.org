'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { GoogleAuthProvider, signInWithPopup, signOut as signOutFirebase } from 'firebase/auth'
import { clientAuth } from '@/lib/firebase/client'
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
  const [showPassword, setShowPassword] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setMessage('')
  }

  async function signInWithGoogle() {
    setBusy(true)
    setMessage('')
    setIsError(false)

    try {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })

      const credential = await signInWithPopup(clientAuth, provider)
      const idToken = await credential.user.getIdToken()

      const response = await fetch('/api/account/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      })

      const result = await response.json().catch(() => null) as {
        error?: string
        redirect?: string
      } | null

      if (!response.ok) {
        await signOutFirebase(clientAuth).catch(() => undefined)
        setIsError(true)
        setMessage(result?.error ?? 'Google sign-in could not be completed. Please try again.')
        return
      }

      const destination =
        result?.redirect === '/admin-dashboard'
          ? '/admin-dashboard'
          : next ?? '/register'

      router.push(destination)
      router.refresh()
    } catch (error) {
      await signOutFirebase(clientAuth).catch(() => undefined)

      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : ''

      const friendlyMessage =
        code === 'auth/unauthorized-domain'
          ? 'This website domain is not authorized for Google sign-in. Add it under Firebase Authentication settings.'
          : code === 'auth/popup-closed-by-user'
            ? 'Google sign-in was cancelled.'
            : code === 'auth/popup-blocked'
              ? 'Your browser blocked the Google sign-in popup. Allow popups and try again.'
              : code === 'auth/account-exists-with-different-credential'
                ? 'An account with this email already uses another sign-in method. Sign in with that method first.'
                : 'Google sign-in could not be completed. Please try again.'

      setIsError(true)
      setMessage(friendlyMessage)
    } finally {
      setBusy(false)
    }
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

            <div className="relative">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'signup' ? 8 : 1}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="pr-12"
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-[#66786e] transition hover:bg-[#dce8dc] hover:text-[#284c3c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#284c3c]"
              >
                {showPassword ? (
                  <svg
                    viewBox="0 0 24 24"
                    width="21"
                    height="21"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a14.4 14.4 0 0 1-3.2 4.1" />
                    <path d="M6.6 6.6C3.6 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="21"
                    height="21"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>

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
            <button
  type="button"
  onClick={signInWithGoogle}
  disabled={busy}
  className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#284c3c]/15 bg-white px-4 text-sm font-semibold text-[#284c3c] shadow-sm transition duration-200 hover:border-[#284c3c]/30 hover:bg-[#f7faf7] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#284c3c]/30 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
>
  <span className="text-xl font-bold text-[#4285F4]">G</span>
  <span>{busy ? 'Connecting to Google…' : 'Continue with Google'}</span>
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
