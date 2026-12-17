import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Calendar, ExternalLink } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { CopyButton } from './copy-button'
import { getSiteSetupState } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'Subscribe to Calendar',
    description: `Subscribe to the ${settings.displayName} calendar feed and never miss an event`,
  }
}

export default async function CalendarSubscribePage({
  searchParams,
}: {
  searchParams: { token?: string }
}) {
  const { token } = searchParams

  if (!token) {
    notFound()
  }

  const { settings } = await getSiteSetupState()
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  ).replace(/\/$/, '')
  const feedUrl = `${baseUrl}/api/calendar/feed.ics?token=${token}`

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white py-12">
      <div className="container-wide max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-2xl bg-scout-100 flex items-center justify-center mx-auto mb-6">
            <Calendar className="w-8 h-8 text-scout-600" />
          </div>
          <h1 className="text-display-md font-bold text-neutral-900 mb-4">
            Subscribe to {settings.displayName} Calendar
          </h1>
          <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
            Add our calendar feed to your calendar app and automatically receive all {settings.displayName} events.
            Your calendar will stay up-to-date as we add, edit, or remove events.
          </p>
        </div>

        {/* Feed URL Card */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <h2 className="text-xl font-semibold text-neutral-900 mb-4">Your Personal Calendar Feed</h2>
            <p className="text-sm text-neutral-600 mb-4">
              This is your unique calendar subscription URL. Copy it and follow the instructions below
              for your calendar app.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={feedUrl}
                className="flex-1 px-4 py-2 border border-neutral-300 rounded-lg bg-neutral-50 text-sm font-mono"
              />
              <CopyButton text={feedUrl} />
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <div className="space-y-6">
          {/* Google Calendar */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-2">Google Calendar</h3>
                  <ol className="space-y-2 text-sm text-neutral-600 list-decimal list-inside">
                    <li>
                      Open{' '}
                      <a
                        href="https://calendar.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-scout-600 hover:underline inline-flex items-center gap-1"
                      >
                        Google Calendar
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                    <li>Click the <strong>+</strong> button next to "Other calendars"</li>
                    <li>Select <strong>"From URL"</strong></li>
                    <li>Paste your calendar feed URL (from above)</li>
                    <li>Click <strong>Add calendar</strong></li>
                  </ol>
                  <p className="text-xs text-neutral-500 mt-3">
                    ℹ️ Google Calendar syncs every 24 hours
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Apple Calendar */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-6 h-6 text-neutral-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-2">
                    Apple Calendar (Mac/iPhone/iPad)
                  </h3>
                  <ol className="space-y-2 text-sm text-neutral-600 list-decimal list-inside">
                    <li>Open <strong>Calendar</strong> app</li>
                    <li>
                      Go to <strong>File → New Calendar Subscription</strong> (Mac) or{' '}
                      <strong>Settings → Accounts → Add Account → Other → Add Subscribed Calendar</strong>{' '}
                      (iOS)
                    </li>
                    <li>Paste your calendar feed URL</li>
                    <li>Click <strong>Subscribe</strong></li>
                    <li>
                      Set auto-refresh to <strong>Every day</strong> or <strong>Every hour</strong>
                    </li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Outlook */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-6 h-6 text-blue-700" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-2">
                    Outlook / Outlook.com
                  </h3>
                  <ol className="space-y-2 text-sm text-neutral-600 list-decimal list-inside">
                    <li>
                      Open{' '}
                      <a
                        href="https://outlook.live.com/calendar"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-scout-600 hover:underline inline-flex items-center gap-1"
                      >
                        Outlook Calendar
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                    <li>Click <strong>Add calendar</strong></li>
                    <li>Select <strong>"Subscribe from web"</strong></li>
                    <li>Paste your calendar feed URL</li>
                    <li>Name it "{settings.displayName} Events"</li>
                    <li>Click <strong>Import</strong></li>
                  </ol>
                  <p className="text-xs text-neutral-500 mt-3">
                    ℹ️ Outlook syncs internet calendars every 3 hours
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FAQ */}
        <Card className="mt-8 bg-scout-50 border-scout-200">
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold text-neutral-900 mb-4">
              Frequently Asked Questions
            </h3>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-neutral-900 mb-1">
                  Will events update automatically?
                </h4>
                <p className="text-sm text-neutral-600">
                  Yes! Your calendar app will check for updates periodically (typically every 3-24
                  hours depending on the app). Any new events, changes, or deletions will sync
                  automatically.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-neutral-900 mb-1">
                  Can I share this URL with others?
                </h4>
                <p className="text-sm text-neutral-600">
                  No, this is your personal subscription URL. Each member gets their own unique link.
                  If you share it, others will be able to see all troop events.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-neutral-900 mb-1">
                  How do I unsubscribe?
                </h4>
                <p className="text-sm text-neutral-600">
                  Simply delete the "{settings.displayName}" calendar from your calendar app. You can resubscribe
                  anytime using this page.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

