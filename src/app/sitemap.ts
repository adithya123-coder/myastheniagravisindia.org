import type { MetadataRoute } from 'next'
import { indexable, siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default function sitemap(): MetadataRoute.Sitemap {
  return indexable ? ['/', '/about-mg', '/classes', '/terms', '/privacy', '/refund-policy', '/medical-disclaimer'].map((path) => ({ url: siteUrl + path })) : []
}
