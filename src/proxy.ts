import { NextResponse, type NextRequest } from 'next/server'
import { sameOrigin } from '@/lib/firebase/origin'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname.startsWith('/api/')) {
    if (pathname.startsWith('/api/payments/')) {
      return NextResponse.json({ error: 'Payments are disabled.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !sameOrigin(request)) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
    }
    return NextResponse.next()
  }

  if (!request.cookies.get('__session')?.value) {
    return NextResponse.redirect(new URL('/admin-access', request.url))
  }
  return NextResponse.next()
}

export const config = { matcher: ['/admin-dashboard/:path*', '/api/:path*'] }
