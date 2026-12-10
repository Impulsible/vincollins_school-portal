// src/app/layout.tsx
import type { Metadata, Viewport } from 'next'
import { Inter, Dancing_Script, Playfair_Display } from 'next/font/google'
import './globals.css'
import { cn } from '@/lib/utils'
import { UserProvider } from '@/contexts/UserContext'
import { PWAProvider } from '@/components/PWAProvider'
import { AppLaunchSplash } from '@/components/AppLaunchSplash'

// ─── Google Fonts ─────────────────────────────────────────────────────────────

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial', 'sans-serif'],
  adjustFontFallback: true,
})

const dancingScript = Dancing_Script({
  subsets: ['latin'],
  variable: '--font-dancing-script',
  display: 'swap',
  preload: false,
  fallback: ['cursive'],
  adjustFontFallback: false,
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
  preload: false,
  fallback: ['Georgia', 'serif'],
  adjustFontFallback: false,
})

// ─── Viewport (Status Bar & Theme Match) ──────────────────────────────────────

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0A2472' },
    { media: '(prefers-color-scheme: dark)', color: '#0A2472' },
  ],
  colorScheme: 'light',
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  metadataBase: new URL('https://vincollinsschools.org'),

  title: {
    default: 'Vincollins Schools | Affordable Quality Education in Lagos',
    template: '%s | Vincollins Schools',
  },

  description:
    'Vincollins Schools in Surulere, Lagos offers Crèche, Nursery, Primary, and College education. Geared towards excellence since 2022.',

  applicationName: 'Vincollins Schools',
  authors: [{ name: 'Mrs. Joy Adaobi Nnoli' }],
  creator: 'Vincollins Schools',
  publisher: 'Vincollins Schools',
  generator: 'Next.js',

  formatDetection: {
    email: true,
    address: true,
    telephone: true,
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: 'https://vincollinsschools.org',
    siteName: 'Vincollins Schools',
    title: 'Vincollins Schools | Primary Portal & Quality Education',
    description:
      'Crèche, Nursery, Primary and College education in Surulere, Lagos. Building excellence, one child at a time.',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Vincollins Schools — Geared Towards Excellence',
        type: 'image/jpeg',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Vincollins Schools | Primary Portal',
    description: 'Affordable, convenient, and excellent education in Surulere.',
    images: ['/images/twitter-image.jpg'],
    creator: '@vincollins',
    site: '@vincollins',
  },

  icons: {
    icon: [
      { url: '/favicon.png', sizes: 'any', type: 'image/png' },
      { url: '/images/logo.png', sizes: 'any', type: 'image/png' },
      { url: '/images/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/images/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/images/logo.png', sizes: '180x180', type: 'image/png' },
      { url: '/images/icons/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: ['/favicon.png'],
  },

  manifest: '/manifest.json',
  alternates: { canonical: 'https://vincollinsschools.org' },
  category: 'education',
  classification: 'Private Educational Institution',

  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-title': 'Vincollins',
    'apple-mobile-web-app-status-bar-style': 'default',
    'mobile-web-app-capable': 'yes',
    'msapplication-TileColor': '#0A2472',
    'msapplication-TileImage': '/images/logo.png',
    'msapplication-config': 'none',
  },
}

// ─── Schema.org JSON-LD ───────────────────────────────────────────────────────

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': 'https://vincollinsschools.org/#organization',
  name: 'Vincollins Schools',
  alternateName: 'Vincollins Primary Portal',
  url: 'https://vincollinsschools.org',
  logo: {
    '@type': 'ImageObject',
    url: 'https://vincollinsschools.org/images/logo.png',
    width: 512,
    height: 512,
  },
  image: 'https://vincollinsschools.org/images/og-image.jpg',
  description:
    'Vincollins Schools offers affordable, convenient, and excellent educational background for children in Lagos.',
  slogan: 'Geared Towards Excellence',
  foundingDate: '2022',
  founder: {
    '@type': 'Person',
    name: 'Mrs. Joy Adaobi Nnoli',
    jobTitle: 'Proprietress',
  },
  address: {
    '@type': 'PostalAddress',
    streetAddress: '7/9 Lawani Street, off Ishaga Road',
    addressLocality: 'Surulere',
    addressRegion: 'Lagos',
    addressCountry: 'NG',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+234-912-1155-554',
    contactType: 'Admissions',
    areaServed: 'NG',
    availableLanguage: ['English'],
  },
  sameAs: [
    'https://facebook.com/vincollins',
    'https://twitter.com/vincollins',
    'https://instagram.com/vincollins',
    'https://linkedin.com/school/vincollins',
  ],
  knowsAbout: [
    'Early Years Education',
    'Primary Education',
    'Secondary Education',
    'Character Building',
    'ICT Education',
  ],
}

// ─── Root Layout ──────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={cn(
        inter.variable,
        dancingScript.variable,
        playfair.variable,
        'font-body',
      )}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://mvittkvxtasayycmzgha.supabase.co"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://mvittkvxtasayycmzgha.supabase.co" />

        {/* Schema.org Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>

      <body
        className={cn(
          'antialiased bg-background text-foreground min-h-screen flex flex-col',
          'selection:bg-primary/20 selection:text-primary',
        )}
        suppressHydrationWarning
      >
        <UserProvider>
          <PWAProvider>
            <AppLaunchSplash>{children}</AppLaunchSplash>
          </PWAProvider>
        </UserProvider>
      </body>
    </html>
  )
}