import type { MetadataRoute } from 'next'
import { indexable, siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  if (!indexable) return { rules: { userAgent: '*', disallow: '/' } }
  // Private pages stay crawlable so that crawlers can see their noindex header.
  return {
    rules: { userAgent: '*', allow: ['/', '/api/packages'], disallow: '/api/' },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
