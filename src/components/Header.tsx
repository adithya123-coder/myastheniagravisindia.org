'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

const links = [
  { href: '/', label: 'Home' },
  { href: '/about-mg', label: 'About MG' },
  { href: '/classes', label: 'Classes' },
]

type HeaderUser = {
  role: string | null
} | null

export function Header({ user }: { user: HeaderUser }) {
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const pathname = usePathname()

  const isAdmin = user?.role === 'admin'
  const accountHref = isAdmin ? '/admin-dashboard' : '/account'
  const accountLabel = isAdmin ? 'Dashboard' : 'My Account'
  const logoutEndpoint = isAdmin
    ? '/api/admin/logout'
    : '/api/account/logout'

  async function handleSignOut() {
    if (signingOut) return

    setSigningOut(true)
    setLogoutError('')
    setOpen(false)

    try {
      const response = await fetch(logoutEndpoint, {
        method: 'POST',
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error('Sign-out request failed.')
      }

      window.location.assign('/')
    } catch {
      setLogoutError('Unable to sign out. Please try again.')
      setSigningOut(false)
    }
  }

  const linkClass = (href: string) =>
    `text-sm font-semibold transition-colors hover:text-[#284c3c] ${
      pathname === href ? 'text-[#284c3c]' : 'text-[#58635d]'
    }`

  const mobileLinkClass =
    'rounded-xl px-4 py-3 text-base font-semibold text-[#33443b] hover:bg-[#dce8dc]'

  return (
    <header className="sticky top-0 z-50 border-b border-[#284c3c]/10 bg-[#f8f7f2]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-5 lg:px-8">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="grid size-9 place-items-center rounded-full bg-[#284c3c] text-sm font-semibold text-white">
            MG
          </span>
          <span>
            <strong className="block font-serif text-[18px] leading-none text-[#284c3c]">
              Steady Within
            </strong>
            <small className="mt-1 block text-[9px] font-semibold tracking-[0.18em] text-[#66786e] uppercase">
              Guided Movement
            </small>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass(link.href)}>
              {link.label}
            </Link>
          ))}

          {user ? (
            <>
              <Link href={accountHref} className={linkClass(accountHref)}>
                {accountLabel}
              </Link>

              {!isAdmin && (
                <Link href="/register" className="button button-primary !min-h-11 !px-5">
                  Register
                </Link>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="rounded-full border border-[#284c3c]/30 px-5 py-2.5 text-sm font-semibold text-[#284c3c] transition-colors hover:bg-[#dce8dc] disabled:opacity-60"
              >
                {signingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/admin-access"
                className="rounded-full border border-[#284c3c]/30 px-5 py-2.5 text-sm font-semibold text-[#284c3c] transition-colors hover:bg-[#dce8dc]"
              >
                Admin
              </Link>
              <Link href="/register" className="button button-primary !min-h-11 !px-5">
                Register
              </Link>
            </>
          )}
        </nav>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-full border border-[#284c3c]/20 text-[#284c3c] md:hidden"
          aria-expanded={open}
          aria-label="Toggle navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="text-xl leading-none">{open ? '×' : '≡'}</span>
        </button>
      </div>

      {open && (
        <nav className="border-t border-[#284c3c]/10 bg-[#f8f7f2] px-5 py-4 md:hidden" aria-label="Mobile navigation">
          <div className="mx-auto grid max-w-[1240px] gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={mobileLinkClass}
              >
                {link.label}
              </Link>
            ))}

            {user ? (
              <>
                <Link
                  href={accountHref}
                  onClick={() => setOpen(false)}
                  className={mobileLinkClass}
                >
                  {accountLabel}
                </Link>

                {!isAdmin && (
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className="button button-primary mt-2"
                  >
                    Register for Classes
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="mt-2 rounded-xl border border-[#284c3c]/30 px-4 py-3 text-left text-base font-semibold text-[#284c3c] hover:bg-[#dce8dc] disabled:opacity-60"
                >
                  {signingOut ? 'Signing out...' : 'Sign Out'}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/admin-access"
                  onClick={() => setOpen(false)}
                  className={mobileLinkClass}
                >
                  Admin
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="button button-primary mt-2"
                >
                  Register for Classes
                </Link>
              </>
            )}
          </div>
        </nav>
      )}

      {logoutError && (
        <p role="alert" className="mx-auto max-w-[1240px] px-5 pb-3 text-sm text-[#8f332b] lg:px-8">
          {logoutError}
        </p>
      )}
    </header>
  )
}