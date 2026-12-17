'use client'

import { useState } from 'react'

type RegistrationPreference = {
  registrationCode: string
  packageName: string | null
  createdAt: string | null
  whatsappConsent: boolean
  whatsappConsentAt: string | null
  registrationStatus: string
}

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })
}

export function WhatsAppConsentManager({
  registrations,
  communityUrl,
}: {
  registrations: RegistrationPreference[]
  communityUrl: string
}) {
  const [items, setItems] = useState(registrations)
  const [busyCode, setBusyCode] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  async function updateConsent(registrationCode: string, consent: boolean) {
    setBusyCode(registrationCode)
    setMessage('')
    try {
      const response = await fetch('/api/account/whatsapp-consent', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationCode, consent }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        setMessage(result.error ?? 'We could not update your WhatsApp preference. Please try again.')
        return
      }
      setItems((current) => current.map((item) => item.registrationCode === registrationCode
        ? { ...item, whatsappConsent: consent, whatsappConsentAt: result.whatsappConsentAt ?? null }
        : item))
      setMessage(consent
        ? 'Your consent has been saved. You may now use the community invitation.'
        : 'Your WhatsApp consent has been withdrawn. The invitation is now hidden.')
    } catch {
      setMessage('We could not reach the server. Please try again.')
    } finally {
      setBusyCode(null)
    }
  }

  return (
    <section className="mt-7 text-left">
      <h2 className="font-serif text-2xl text-[#284c3c]">WhatsApp community preferences</h2>
      <p className="mt-2 text-sm leading-6 text-[#5d6b63]">
        Joining is optional. Other group members may be able to see your phone number and WhatsApp profile information. You can withdraw your consent here at any time.
      </p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-xl bg-[#f8f7f2] p-4 text-sm text-[#5d6b63]">
          Your registration history will appear here after you register for a class.
        </p>
      ) : (
        <div className="mt-4 grid gap-3">
          {items.map((item) => (
            <article key={item.registrationCode} className="rounded-xl border border-[#284c3c]/10 bg-[#f8f7f2] p-4">
              <h3 className="font-medium text-[#284c3c]">{item.packageName || 'Class registration'}</h3>
              <p className="mt-1 text-xs text-[#718078]">Registered {formatDate(item.createdAt)} · {item.registrationStatus === 'cancelled' ? 'Cancelled' : 'Registration completed'}</p>
              <p className="mt-2 text-sm text-[#5d6b63]">
                WhatsApp consent: <strong>{item.whatsappConsent ? 'Active' : 'Not given'}</strong>
              </p>
              {item.whatsappConsent && (
                <>
                  <p className="mt-1 text-xs text-[#718078]">Consent recorded: {formatDate(item.whatsappConsentAt)}</p>
                  <a
                    href={communityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex min-h-10 items-center justify-center rounded-full bg-[#25a244] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f8b3b]"
                  >
                    Join WhatsApp Community
                  </a>
                </>
              )}
              <div className="mt-3">
                {item.whatsappConsent ? (
                  <button
                    type="button"
                    disabled={busyCode !== null}
                    onClick={() => void updateConsent(item.registrationCode, false)}
                    className="text-sm font-medium text-[#7b3c32] underline underline-offset-2 disabled:opacity-50"
                  >
                    {busyCode === item.registrationCode ? 'Saving…' : 'Withdraw WhatsApp consent'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyCode !== null}
                    onClick={() => void updateConsent(item.registrationCode, true)}
                    className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#284c3c]/25 px-4 py-2 text-sm font-medium text-[#284c3c] hover:bg-[#dce8dc]/60 disabled:opacity-50"
                  >
                    {busyCode === item.registrationCode ? 'Saving…' : 'Give WhatsApp consent'}
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs leading-5 text-[#718078]">
                Clicking the invitation does not confirm group membership. Only an administrator can verify and mark membership as confirmed.
              </p>
            </article>
          ))}
        </div>
      )}
      {message && <p role="status" aria-live="polite" className="mt-3 text-sm text-[#284c3c]">{message}</p>}
    </section>
  )
}
