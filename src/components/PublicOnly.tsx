'use client'

import { usePathname } from 'next/navigation'

// Hides the public header/footer on the separate administrator portal.
export function PublicOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname?.startsWith('/admin-')) return null
  return <>{children}</>
}
