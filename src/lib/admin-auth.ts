import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/firebase/auth-server'

/** Firebase custom claims and the approved email are verified by the session token. */
export const getAdmin = cache(async () => {
  const user = await currentUser()
  return user?.role === 'admin' ? user : null
})

export async function requireAdmin() {
  const admin = await getAdmin()
  if (!admin) redirect('/admin-access')
  return admin
}
