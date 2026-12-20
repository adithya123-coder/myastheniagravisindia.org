import { currentUser } from '@/lib/firebase/auth-server'

export async function GET(request: Request) {
  const user = await currentUser()
  const destination = user?.role === 'admin' ? '/admin-dashboard' : '/admin-access'
  return Response.redirect(new URL(destination, request.url), 307)
}
