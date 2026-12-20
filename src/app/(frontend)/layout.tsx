import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import { Footer } from '@/components/Footer'
import { KeyEventGuard } from '@/components/KeyEventGuard'
import { PublicOnly } from '@/components/PublicOnly'
import { Header } from '@/components/Header'
import { appAuth } from '@/lib/app-auth'
import { BodyCustomCode, renderHeadCustomCode } from '@/lib/custom-code'
import { makeSiteSettings, sanitizeHtmlAttribute } from '@/lib/site-settings'
import { siteUrl } from '@/lib/seo'
import './styles.css'

const defaultTitle = 'Steady Within | MG-Aware Guided Movement'
const title = makeSiteSettings.title ?? defaultTitle
const description =
  makeSiteSettings.description ??
  'Myasthenia Gravis awareness and supervised gentle movement class registration.'
const favicon = makeSiteSettings.icons?.icon ?? '/favicon.svg'
const socialImage = makeSiteSettings.openGraph?.image
const googleAnalyticsId = sanitizeHtmlAttribute(makeSiteSettings.analytics?.googleAnalyticsId)

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  robots: makeSiteSettings.robots?.index === false ? { follow: false, index: false } : undefined,
  icons: favicon ? { icon: favicon } : undefined,
  openGraph: {
    title,
    description,
    images: socialImage ? [socialImage] : undefined,
  },
  twitter: socialImage
    ? {
        card: 'summary_large_image',
        images: [socialImage],
      }
    : undefined,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const language = sanitizeHtmlAttribute(makeSiteSettings.language) || 'en'
  const addBypassLinks = makeSiteSettings.accessibility?.addBypassLinks === true
  const customScripts = makeSiteSettings.customScripts
  const user = await appAuth.getUser()

  return (
    <html lang={language}>
      <head>
        {renderHeadCustomCode(customScripts?.headStart, 'head-start')}
        {renderHeadCustomCode(customScripts?.headEnd, 'head-end')}
      </head>
      <body className="min-h-screen bg-[#f8f7f2] text-[#292e2b] antialiased">
        <KeyEventGuard />
        <BodyCustomCode html={customScripts?.bodyStart} />
        {addBypassLinks && (
          <a className="figma-bypass-link" href="#root">
            Skip to content
          </a>
        )}
        <div id="root" tabIndex={-1}>
          <PublicOnly>
            <Header isSignedIn={Boolean(user)} isAdmin={user?.role === 'admin'} />
          </PublicOnly>
          {children}
          <PublicOnly>
            <Footer />
          </PublicOnly>
        </div>
        {googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="figma-google-analytics" strategy="afterInteractive">
              {`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(googleAnalyticsId)});
`}
            </Script>
          </>
        )}
        <BodyCustomCode html={customScripts?.bodyEnd} />
      </body>
    </html>
  )
}
