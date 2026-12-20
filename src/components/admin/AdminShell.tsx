'use client'

import {
  BarChart3, CalendarDays, CreditCard, LayoutDashboard, LogOut, Menu, MessageCircle,
  Package, Settings, Users, UserSquare, X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

const nav = [
  { href: '/admin-dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin-dashboard/registrations', label: 'Registrations', icon: Users },
  { href: '/admin-dashboard/participants', label: 'Participants', icon: UserSquare },
  { href: '/admin-dashboard/packages', label: 'Class Packages', icon: Package },
  { href: '/admin-dashboard/classes', label: 'Class Management', icon: CalendarDays },
  { href: '/admin-dashboard/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin-dashboard/whatsapp', label: 'WhatsApp Community', icon: MessageCircle },
  { href: '/admin-dashboard/reports', label: 'Reports', icon: BarChart3 },
  { href: '/admin-dashboard/settings', label: 'Settings', icon: Settings },
]

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const pathname = usePathname()

  async function logout() {
    setBusy(true)
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null)
    window.location.replace('/')
  }

  const sidebar = (
    <nav className="flex h-full flex-col bg-[#284c3c] p-5 text-white">
      <div className="mb-8 px-2">
        <p className="font-serif text-xl tracking-[0.12em]">STEADY WITHIN</p>
        <p className="text-xs text-[#dce8dc]/80">Administrator Dashboard</p>
      </div>
      <ul className="flex-1 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === '/admin-dashboard' ? pathname === href : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active ? 'bg-[#dce8dc] text-[#284c3c]' : 'text-[#dce8dc] hover:bg-white/10'
                }`}
              >
                <Icon size={18} /> {label}
              </Link>
            </li>
          )
        })}
      </ul>
      <button
        onClick={logout}
        disabled={busy}
        className="mt-6 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#dce8dc] transition hover:bg-white/10"
      >
        <LogOut size={18} /> {busy ? 'Signing out…' : 'Log out'}
      </button>
    </nav>
  )

  return (
    <div className="min-h-screen bg-[#f8f7f2] lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72">{sidebar}</aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[#284c3c]/10 bg-[#f8f7f2]/95 px-5 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-[#284c3c] hover:bg-[#dce8dc] lg:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div>
              <p className="font-serif text-lg leading-tight text-[#284c3c]">Welcome, Administrator!</p>
              <p className="hidden text-xs text-[#718078] sm:block">STEADY WITHIN · Administrator Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-[#284c3c]">Administrator</p>
              <p className="text-xs text-[#718078]">{email}</p>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-[#284c3c] text-sm font-semibold text-white">A</span>
            <button
              onClick={logout}
              disabled={busy}
              className="flex items-center gap-2 rounded-full border border-[#284c3c]/25 px-3 py-2 text-xs text-[#284c3c] hover:bg-[#dce8dc]/60 sm:px-4 sm:text-sm"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </header>
        <main className="p-5 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
