import { Metadata } from 'next'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, hasRole } from '@/lib/rbac'
import {
  formatTime,
  getEventCategoryLabel,
  eventCurrentlyListedWhere,
  eventPastWhere,
} from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, MapPin, Clock, DollarSign, CheckCircle } from 'lucide-react'
import { CalendarSubscriptionCard } from './calendar-subscription-card'

export const metadata: Metadata = {
  title: 'Events',
  description: 'View and RSVP to events.',
}

async function getEvents(userId: string) {
  try {
    return await prisma.event.findMany({
      where: eventCurrentlyListedWhere(),
      orderBy: { startDatetime: 'asc' },
      include: {
        rsvps: {
          where: { userId },
        },
        permissionAcks: {
          where: { parentUserId: userId },
        },
        paymentMarks: {
          where: { parentUserId: userId },
        },
      },
    })
  } catch {
    return []
  }
}

async function getPastEvents() {
  try {
    const oneYearAgo = new Date()
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)

    return await prisma.event.findMany({
      where: {
        AND: [{ startDatetime: { gte: oneYearAgo } }, eventPastWhere()],
      },
      orderBy: { startDatetime: 'desc' },
      select: {
        id: true,
        title: true,
        startDatetime: true,
        category: true,
        locationText: true,
        _count: {
          select: {
            rsvps: { where: { status: 'going', parentConfirmed: true } },
          },
        },
      },
    })
  } catch {
    return []
  }
}

export default async function EventsPage() {
  const session = await getSession()
  if (!session) return null

  const roles = await getUserRoles(session.user.id)
  const isLeader = hasRole(roles, 'LEADER') || hasRole(roles, 'ADMIN_LEADER')
  const [events, pastEvents] = await Promise.all([
    getEvents(session.user.id),
    isLeader ? getPastEvents() : Promise.resolve([]),
  ])

  // Group by month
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
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Events</h1>
          <p className="text-neutral-600 mt-1">RSVP and manage your event attendance</p>
        </div>
        <CalendarSubscriptionCard />
      </div>

      {events.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Calendar className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No upcoming events</h3>
            <p className="text-neutral-600">Check back soon for new adventures.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(eventsByMonth).map(([monthYear, monthEvents]) => (
            <section key={monthYear}>
              <h2 className="text-lg font-semibold text-neutral-900 mb-2 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-scout-600" />
                {monthYear}
              </h2>
              <div className="space-y-3">
                {monthEvents.map((event) => {
                  const rsvp = event.rsvps[0]
                  const hasPermission = event.permissionAcks.some((a) => !a.scoutUserId)
                  const hasPaid = event.paymentMarks.some((p) => !p.scoutUserId)

                  return (
                    <Link key={event.id} href={`/app/events/${event.id}`} className="block">
                      <Card interactive className="p-[0.5rem]">
                        <CardContent className="py-[0.5rem]">
                          <div className="flex items-start gap-3">
                            {/* Date */}
                            <div className="flex md:flex-col items-center gap-2 md:gap-0 md:w-16 flex-shrink-0 text-center">
                              <span className="text-3xl font-bold text-scout-600 leading-none">
                                {new Date(event.startDatetime).getDate()}
                              </span>
                              <span className="text-sm text-neutral-500 uppercase leading-tight">
                                {new Date(event.startDatetime).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                })}
                              </span>
                            </div>

                            {/* Details */}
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
                                  {formatTime(event.startDatetime)}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <MapPin className="w-4 h-4" />
                                  {event.locationText}
                                </span>
                                {event.costAmount && event.costAmount > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    <DollarSign className="w-4 h-4" />
                                    ${event.costAmount}
                                  </span>
                                )}
                                {event.costAmount && event.costAmount > 0 && rsvp?.status === 'going' && (
                                  <>
                                    {hasPermission ? (
                                      <Badge variant="info">Permission ✓</Badge>
                                    ) : (
                                      <Badge variant="warning">Permission Needed</Badge>
                                    )}
                                    {hasPaid ? (
                                      <Badge variant="success">Paid ✓</Badge>
                                    ) : (
                                      <Badge variant="warning">Payment Needed</Badge>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Primary RSVP status — top right, across from the date */}
                            <div className="flex-shrink-0">
                              {rsvp ? (
                                <Badge variant={rsvp.status === 'going' ? 'success' : 'danger'}>
                                  {rsvp.status === 'going' ? (
                                    <>
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Going
                                    </>
                                  ) : (
                                    'Not Going'
                                  )}
                                </Badge>
                              ) : event.rsvpRequired ? (
                                <Badge variant="warning">RSVP Needed</Badge>
                              ) : null}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Past Events - Leaders Only */}
      {isLeader && pastEvents.length > 0 && (
        <div className="space-y-6 mt-12">
          <div className="border-t border-neutral-200 pt-8">
            <h2 className="text-xl font-bold text-neutral-900 mb-1">Past Events</h2>
            <p className="text-neutral-500 text-sm">Last 12 months</p>
          </div>

          <div className="space-y-3">
            {pastEvents.map((event) => (
              <Link key={event.id} href={`/app/events/${event.id}`} className="block">
                <Card interactive>
                  <CardContent className="py-4">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-center w-16 flex-shrink-0 text-center">
                        <span className="text-2xl font-bold text-neutral-400">
                          {new Date(event.startDatetime).getDate()}
                        </span>
                        <span className="text-xs text-neutral-400 uppercase">
                          {new Date(event.startDatetime).toLocaleDateString('en-US', {
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-neutral-700">{event.title}</h3>
                          <Badge variant={event.category as any} className="text-xs">
                            {getEventCategoryLabel(event.category)}
                          </Badge>
                        </div>
                        <p className="text-sm text-neutral-500">{event.locationText}</p>
                      </div>
                      <div className="flex-shrink-0">
                        <Badge variant="default">
                          {event._count.rsvps} attended
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
