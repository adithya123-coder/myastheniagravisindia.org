import type { Metadata } from 'next'

const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '')
// Only a Vercel production build with an https NEXT_PUBLIC_SITE_URL is indexable.
export const indexable = process.env.VERCEL_ENV === 'production' && Boolean(raw?.startsWith('https://'))
export const siteUrl = raw || 'http://localhost:3000'

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: indexable ? { canonical: path } : undefined,
    robots: { index: indexable, follow: indexable },
    openGraph: { title, description, url: path, siteName: 'Steady Within', type: 'website' },
    twitter: { card: 'summary', title, description },
  }
}
