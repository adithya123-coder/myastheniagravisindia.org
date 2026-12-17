import type { NextConfig } from 'next'

const privateHeaders = [
  { key: 'Cache-Control', value: 'no-store, max-age=0' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
]

const nextConfig: NextConfig = {
  async headers() {
    return [
      ...['/admin-dashboard/:path*', '/account/:path*', '/login', '/register', '/reset-password', '/registration-confirmed/:path*', '/api/:path*'].map((source) => ({ source, headers: privateHeaders })),
    ]
  },
  experimental: {
    cpus: 2,
  },
}

export default nextConfig
