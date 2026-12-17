'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import { WHATSAPP_COMMUNITY_URL } from '@/lib/registration-config'

import type { ClassPackage } from './PackageList'

const WHATSAPP_CONSENT =
  'I understand that joining the WhatsApp community may allow other group members to view my phone number and WhatsApp profile information. I voluntarily agree to join the community.'

export function RegistrationForm({
  initial,
}: {
  initial?: { fullName: string; email: string; mobile: string }
}) {
  const [packages, setPackages] = useState<ClassPackage[]>([])
  const [loadingPackages, setLoadingPackages] = useState(true)
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [urgent, setUrgent] = useState(false)
  const [registered, setRegistered] = useState('')
  const [inviteUrl, setInviteUrl] = useState('')
  const idempotencyKey = useRef('')
  const [whatsappConsent, setWhatsappConsent] = useState(false)
  const inFlight = useRef(false)

  useEffect(() => {
    fetch('/api/packages')
      .then((response) => response.json())
      .then((data: { packages?: ClassPackage[] }) => setPackages(data.packages ?? []))
      .catch(() => setPackages([]))
      .finally(() => setLoadingPackages(false))
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setStatus('')
    setUrgent(false)
    setSubmitting(true)
    const form = new FormData(event.currentTarget)
    const emergencySymptoms = String(form.get('emergencySymptoms') ?? '')
    if (emergencySymptoms !== 'none') {
      setUrgent(true)
      setStatus(
        'Breathing difficulty, severe swallowing problems, or rapidly worsening weakness require immediate medical attention. Call 112 in India.',
      )
      setSubmitting(false)
      inFlight.current = false
      return
    }

    const body = {
      fullName: form.get('fullName'),
      mobile: form.get('mobile'),
      email: form.get('email'),
      city: form.get('city'),
      selectedPackage: form.get('selectedPackage'),
      emergencySymptoms,
      medicalClearance: form.get('medicalClearance') === 'on',
      privacyConsent: form.get('privacyConsent') === 'on',
      whatsappConsent,
      idempotencyKey: (idempotencyKey.current ||= crypto.randomUUID()),
    }

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = (await response.json()) as {
        error?: string
        message?: string
        urgent?: boolean
        configurationPending?: boolean
        key?: string
        orderID?: string
        amount?: number
        currency?: string
        registered?: boolean
        registrationCode?: string
        packageName?: string
        participant?: { name: string; mobile: string; email?: string }
      }
      if (response.status === 401) {
        window.location.assign('/login?next=%2Fregister')
        return
      }
      if (!response.ok) {
        setUrgent(Boolean(result.urgent))
        setStatus(result.message ?? result.error ?? 'Registration could not be completed.')
        return
      }

      if (result.registered) {
        setRegistered(result.registrationCode ?? '')
        if (whatsappConsent) void giveConsent(result.registrationCode)
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      setStatus(result.error ?? 'Registration could not be completed.')
    } catch {
      setStatus('We could not reach the server. Please try again.')
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  async function giveConsent(code = registered) {
    setStatus('')
    const response = await fetch('/api/account/whatsapp-consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationCode: code, consent: true }),
    }).catch(() => null)
    if (response?.ok) setInviteUrl((await response.json()).url)
    else setStatus('We could not record your consent. Please try again.')
  }

  if (registered) {
    return (
      <div className="registration-form text-center" role="status">
        <h2 className="page-title !text-3xl">Registration Successful!</h2>
        <p className="mt-4 text-sm leading-7 text-[#5b6861]">
          Thank you for registering with Steady Within. Your registration details have been
          successfully submitted. Our team will review your enrollment details.
        </p>
        <p className="mt-3 text-sm leading-7 text-[#5b6861]">
          You can now join our official WhatsApp community to receive updates, announcements, class
          information and community notifications. Joining is optional.
        </p>
        <p className="mt-3 text-sm font-semibold leading-7 text-[#284c3c]">
          Clicking the link does not automatically confirm your group membership. Membership is
          confirmed manually by the administrator.
        </p>
        {status && <p className="mt-3 text-sm">{status}</p>}
        <label className="check-field mx-auto mt-6 max-w-xl text-left">
          <input
            type="checkbox"
            checked={whatsappConsent}
            disabled={Boolean(inviteUrl)}
            onChange={(e) => {
              setWhatsappConsent(e.target.checked)
              if (e.target.checked) void giveConsent()
            }}
          />
          <span>{WHATSAPP_CONSENT}</span>
        </label>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 md:flex-row">
          {inviteUrl && (
            <a href={inviteUrl} target="_blank" rel="noopener noreferrer" className="button w-full bg-[#25a244] text-white md:w-auto">
              Join Our WhatsApp Community
            </a>
          )}
          <Link href="/" className="button button-secondary w-full md:w-auto">
            Back to Home
          </Link>
        </div>
        <p className="mt-4 text-xs leading-5 text-[#718078]">
          Your registration details are private and are never shared with the WhatsApp group. We
          recommend the group use admin approval for new members. See our{' '}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="registration-form">
      <div className="form-section">
        <div className="step-label">
          <span>1</span> Your details
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <label className="field">
            <span>Full name *</span>
            <input
              name="fullName"
              required
              minLength={2}
              autoComplete="name"
              defaultValue={initial?.fullName}
            />
          </label>
          <label className="field">
            <span>Mobile number *</span>
            <input
              name="mobile"
              required
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              defaultValue={initial?.mobile}
            />
          </label>
          <label className="field">
            <span>
              Email address <small>(optional)</small>
            </span>
            <input name="email" type="email" autoComplete="email" defaultValue={initial?.email} />
          </label>
          <label className="field">
            <span>City *</span>
            <input name="city" required minLength={2} autoComplete="address-level2" />
          </label>
        </div>
      </div>

      <div className="form-section">
        <div className="step-label">
          <span>2</span> Select a class package
        </div>
        <label className="field">
          <span>
            Available package <small>(optional)</small>
          </span>
          <select
            name="selectedPackage"
            disabled={loadingPackages}
          >
            <option value="">
              {loadingPackages
                ? 'Loading packages…'
                : packages.length
                  ? 'No package selected'
                  : 'No packages published yet — you can still register'}
            </option>
            {packages.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — ₹{item.price.toLocaleString('en-IN')} — {item.duration}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-section">
        <div className="step-label">
          <span>3</span> Safety check
        </div>
        <div className="safety-note">
          This check is not a diagnosis. If symptoms are severe or worsening, enrollment pauses so
          you can seek appropriate medical care.
        </div>
        <label className="field mt-5">
          <span>Are you currently experiencing any of the following? *</span>
          <select name="emergencySymptoms" required>
            <option value="">Select one</option>
            <option value="none">No severe or rapidly worsening symptoms</option>
            <option value="breathing">Severe or worsening breathing difficulty</option>
            <option value="swallowing">Severe or worsening swallowing difficulty</option>
            <option value="weakness">Rapidly worsening weakness</option>
          </select>
        </label>
        <label className="check-field">
          <input name="medicalClearance" type="checkbox" required />
          <span>
            I have discussed exercise suitability with my treating neurologist and have appropriate
            medical clearance to participate.
          </span>
        </label>
        <label className="check-field">
          <input name="privacyConsent" type="checkbox" required />
          <span>
            I agree to the <Link href="/privacy">Privacy Policy</Link> and{' '}
            <Link href="/terms">Class Terms</Link>.
          </span>
        </label>
        <label className="check-field">
          <input
            type="checkbox"
            checked={whatsappConsent}
            onChange={(e) => setWhatsappConsent(e.target.checked)}
          />
          <span>
            {WHATSAPP_CONSENT} <em>(Optional — only needed if you choose to join.)</em>
          </span>
        </label>
      </div>

      {status && (
        <div role="alert" className={urgent ? 'alert alert-urgent' : 'alert'}>
          <strong>{urgent ? 'Seek urgent medical care' : 'Registration update'}</strong>
          <p>{status}</p>
        </div>
      )}

      <button
        type="submit"
        className="button button-primary w-full md:w-auto"
        disabled={submitting}
      >
        {submitting ? 'Submitting…' : 'Submit Registration'}
      </button>
      <p className="mt-4 text-xs leading-5 text-[#718078]">
        Joining the WhatsApp community is optional. Your details stay private and are reviewed by the
        trainer.
      </p>
    </form>
  )
}
