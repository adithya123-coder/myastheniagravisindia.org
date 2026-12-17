'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { btnCls, inputCls } from './ui'

type Pkg = { id: string; name: string; description: string; price: number; duration: string; timing: string; active: boolean }

export function PackageForm({ pkg }: { pkg?: Pkg }) {
  const router = useRouter()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const formEl = e.currentTarget
    const f = new FormData(formEl)
    setBusy(true)
    setMsg('')
    const res = await fetch(pkg ? `/api/admin/packages/${pkg.id}` : '/api/admin/packages', {
      method: pkg ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: f.get('name'), description: f.get('description'), price: Number(f.get('price')),
        duration: f.get('duration'), timing: f.get('timing'), active: f.get('active') === 'on',
      }),
    }).catch(() => null)
    const data = (await res?.json().catch(() => null)) as { error?: string } | null
    setBusy(false)
    if (res?.ok) {
      setMsg(pkg ? 'Saved.' : 'Package added.')
      if (!pkg) formEl.reset()
      router.refresh()
    } else setMsg(data?.error ?? 'Could not save package.')
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <input name="name" required placeholder="Package name" defaultValue={pkg?.name} className={inputCls} />
      <input name="price" required type="number" min={1} placeholder="Price (INR)" defaultValue={pkg?.price} className={inputCls} />
      <input name="duration" required placeholder="Duration (real value)" defaultValue={pkg?.duration} className={inputCls} />
      <input name="timing" placeholder="Timing / schedule note (optional)" defaultValue={pkg?.timing} className={inputCls} />
      <textarea name="description" required rows={3} placeholder="What is included" defaultValue={pkg?.description} className={`${inputCls} sm:col-span-2`} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={pkg?.active ?? true} /> Active (visible on registration form)</label>
      <div className="flex items-center gap-3 sm:justify-end">
        {msg && <span role="status" className="text-sm text-[#284c3c]">{msg}</span>}
        <button disabled={busy} className={btnCls}>{busy ? 'Saving…' : pkg ? 'Save package' : 'Add package'}</button>
      </div>
    </form>
  )
}
