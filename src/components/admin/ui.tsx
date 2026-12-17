import type { ReactNode } from 'react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-[#284c3c] md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#5d6b63]">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

export function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-[#284c3c]/10 bg-white p-5 shadow-sm ${className}`}>
      {title && <h2 className="mb-4 font-serif text-xl text-[#284c3c]">{title}</h2>}
      {children}
    </section>
  )
}

export function StatCard({ label, value, icon, hint }: { label: string; value: number | string; icon: ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#284c3c]/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between text-[#82977b]">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#5d6b63]">{label}</span>
        <span className="grid size-9 place-items-center rounded-full bg-[#dce8dc] text-[#284c3c]">{icon}</span>
      </div>
      <p className="mt-3 font-serif text-4xl text-[#284c3c]">{value}</p>
      {hint && <p className="mt-1 text-xs text-[#718078]">{hint}</p>}
    </div>
  )
}

const tones: Record<string, string> = {
  green: 'bg-[#dce8dc] text-[#284c3c]',
  amber: 'bg-[#f3e6c8] text-[#7a5a14]',
  red: 'bg-[#f3d6d2] text-[#8a2f25]',
  grey: 'bg-[#edE5d8] text-[#5b5346]',
}

export function Badge({ tone = 'grey', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  )
}

export const payTone = (s?: string | null) =>
  s === 'successful' ? 'green' : s === 'failed' ? 'red' : s === 'refunded' || s === 'not_required' ? 'grey' : 'amber'

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-[#f8f7f2] p-6 text-center text-sm text-[#5d6b63]">{children}</p>
}

export const inputCls =
  'w-full rounded-xl border border-[#284c3c]/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#284c3c] focus:ring-2 focus:ring-[#dce8dc]'
export const btnCls =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#284c3c] px-5 text-sm font-medium text-white transition hover:bg-[#1f3d30] disabled:opacity-60'
export const btnGhostCls =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#284c3c]/25 px-5 text-sm font-medium text-[#284c3c] transition hover:bg-[#dce8dc]/60'
