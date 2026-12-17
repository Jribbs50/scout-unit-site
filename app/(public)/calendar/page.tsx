import { Metadata } from 'next'
import { prisma } from '@/lib/db'
import {
  formatTime,
  isMultiDayEvent,
  formatDateRange,
  getEventCategoryLabel,
  eventCurrentlyListedWhere,
} from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock } from 'lucide-react'
import { getSession } from '@/lib/auth'
import { getSiteSetupState } from '@/lib/site-settings'

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteSetupState()
  return {
    title: 'Calendar',
    description: `View upcoming ${settings.displayName} events and activities.`,
  }
}

async function getPublicEvents() {
  try {
    return await prisma.event.findMany({
      where: {
        visibility: 'public',
        ...eventCurrentlyListedWhere(),
      },
      orderBy: { startDatetime: 'asc' },
    })
  } catch {
    return []
  }
}

export default async function CalendarPage() {
  const [events, session] = await Promise.all([getPublicEvents(), getSession()])
  const isLoggedIn = !!session?.user

  // Group events by month
  const eventsByMonth = events.reduce(
    (acc, event) => {
      const monthYear = new Date(event.startDatetime).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
      if (!acc[monthYear]) {
        acc[monthYear] = []
      }
      acc[monthYear].push(event)
      return acc
    },
    {} as Record<string, typeof events>
  )

  return (
    <div className="section">
      <div className="container-wide">
        {/* Header */}
        <div className="max-w-3xl mb-12">
          <h1 className="text-display-md md:text-display-lg font-bold text-neutral-900 mb-4">
            Upcoming Events
          </h1>
          <p className="text-lg text-neutral-600">
            Join us for campouts, service projects, and more. Members can see additional events and
            details by logging in.
          </p>
        </div>

        {/* Events List */}
        {events.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-neutral-900 mb-2">No upcoming events</h3>
              <p className="text-neutral-600">
                Check back soon for our next adventure.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.entries(eventsByMonth).map(([monthYear, monthEvents]) => (
              <div key={monthYear}>
                <h2 className="text-xl font-semibold text-neutral-900 mb-3 flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-scout-100 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-scout-600" />
                  </span>
                  {monthYear}
                </h2>
                <div className="grid gap-3">
                  {monthEvents.map((event) => {
                    const isMultiDay = isMultiDayEvent(event.startDatetime, event.endDatetime)

                    return (
                      <Card key={event.id} className="p-[0.5rem]">
                        <CardContent className="py-[0.5rem]">
                          <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                            {/* Date Box */}
                            <div className="flex sm:flex-col items-center gap-2 sm:gap-0 sm:w-20 flex-shrink-0">
                              <span className="text-3xl sm:text-4xl font-bold text-scout-600 leading-none">
                                {new Date(event.startDatetime).getDate()}
                              </span>
                              <span className="text-sm text-neutral-500 uppercase leading-tight">
                                {new Date(event.startDatetime).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                })}
                              </span>
                            </div>

                            {/* Event Details */}
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-semibold text-neutral-900 leading-tight">
                                  {event.title}
                                </h3>
                                <Badge variant={event.category as any}>
                                  {getEventCategoryLabel(event.category)}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600">
                                <span className="flex items-center gap-1.5">
                                  <Clock className="w-4 h-4" />
                                  {isMultiDay && event.endDatetime ? (
                                    formatDateRange(event.startDatetime, event.endDatetime)
                                  ) : (
                                    <>
                                      {formatTime(event.startDatetime)}
                                      {event.endDatetime && ` - ${formatTime(event.endDatetime)}`}
                                    </>
                                  )}
                                </span>
                              </div>
                              {event.description && (
                                <p className="mt-1 text-neutral-600 line-clamp-2">
                                  {event.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Note for members - only show when logged out */}
        {!isLoggedIn && (
          <div className="mt-12 p-6 bg-neutral-50 rounded-2xl text-center">
            <p className="text-neutral-600">
              <span className="font-medium text-neutral-900">Members:</span> Log in to see all events,
              RSVP, and access detailed information.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
