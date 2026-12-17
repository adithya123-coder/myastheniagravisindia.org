'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Card, btnCls, inputCls } from './ui'

export function RegistrationActions({ id, status, membership }: { id: string; status: string; membership: string }) {
  const router = useRouter()
  const [registrationStatus, setStatus] = useState(status)
  const [whatsappMembership, setMembership] = useState(membership)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    setMsg('')
    const res = await fetch(`/api/admin/registrations/${id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationStatus, whatsappMembership }),
    }).catch(() => null)
    setBusy(false)
    if (res?.ok) {
      setMsg('Saved.')
      router.refresh()
    } else setMsg('Could not save changes.')
  }

  return (
    <Card title="Manage">
      <div className="space-y-4">
        <label className="block text-sm">Registration status
          <select value={registrationStatus} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} mt-1`}>
            <option value="completed">Registration completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label className="block text-sm">WhatsApp membership
          <select value={whatsappMembership} onChange={(e) => setMembership(e.target.value)} className={`${inputCls} mt-1`}>
            <option value="not_confirmed">Not confirmed</option>
            <option value="confirmed">Confirmed (I verified this person in the group)</option>
          </select>
        </label>
        <p className="text-xs text-[#718078]">Confirm WhatsApp membership only after checking that the participant has joined the community.</p>
        <button onClick={save} disabled={busy} className={btnCls}>{busy ? 'Saving…' : 'Save changes'}</button>
        {msg && <p role="status" className="text-sm text-[#284c3c]">{msg}</p>}
      </div>
    </Card>
  )
}
