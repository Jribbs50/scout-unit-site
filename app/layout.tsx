import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Toaster } from 'react-hot-toast'
import './globals.css'
import { Providers } from '@/components/providers'
import { scoutPaletteStyle } from '@/lib/scout-palette'
import { getSiteSetupState } from '@/lib/site-settings'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  const title = `${settings.displayName} | ${settings.tagline}`
  const description = `Join ${settings.displayName} for adventure, leadership development, and community service.`

  return {
    title: {
      default: title,
      template: `%s | ${settings.displayName}`,
    },
    description,
    keywords: ['Scouting', settings.displayName, settings.unitLabel, 'Leadership', 'Adventure', 'Community Service'],
    authors: [{ name: settings.displayName }],
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: settings.displayName,
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#ffffff',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { settings, needsSetup } = await getSiteSetupState()
  const pathname = headers().get('x-pathname') || ''
  if (needsSetup && pathname && pathname !== '/setup' && !pathname.startsWith('/api')) {
    redirect('/setup')
  }

  return (
    <html lang="en" className="scroll-smooth" style={scoutPaletteStyle(settings.accentColor)}>
      <body className="min-h-screen bg-white text-neutral-900 antialiased">
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#171717',
                color: '#fff',
                borderRadius: '12px',
                padding: '12px 16px',
              },
              success: {
                iconTheme: {
                  primary: '#22c55e',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
