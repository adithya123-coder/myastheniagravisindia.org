import { cookies } from 'next/headers'

import { Header } from '@/components/Header'
import { currentUser } from '@/lib/firebase/auth-server'

export async function AuthAwareHeader() {
  const cookieStore = await cookies()
  const hasSession = Boolean(cookieStore.get('__session')?.value)
  const user = hasSession ? await currentUser() : null

  return <Header user={user ? { role: user.role } : null} />
}