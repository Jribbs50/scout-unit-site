import { Metadata } from 'next'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { formatDate, formatTime, isEventCurrentlyListed } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar, Plus, Users, Clock, MapPin, Pencil, Eye } from 'lucide-react'
import { EventNotifyNonRsvpButton } from '@/components/admin/event-notify-non-rsvp-button'

export const metadata: Metadata = {
  title: 'Manage Events',
  description: 'Create and manage events.',
}

async function getEvents() {
  try {
    return await prisma.event.findMany({
      orderBy: { startDatetime: 'asc' },
      include: {
        _count: {
          select: {
            rsvps: { where: { status: 'going' } },
          },
        },
      },
    })
  } catch {
    return []
  }
}

export default async function AdminEventsPage() {
  await requireLeader()
  const events = await getEvents()

  const upcomingEvents = events.filter((e) =>
    isEventCurrentlyListed(e.startDatetime, e.endDatetime)
  )
  const pastEvents = events
    .filter((e) => !isEventCurrentlyListed(e.startDatetime, e.endDatetime))
    .sort((a, b) => b.startDatetime.getTime() - a.startDatetime.getTime())

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">Manage Events</h1>
          <p className="text-neutral-600 mt-1">Create and manage events</p>
        </div>
        <Link href="/app/admin/events/new">
          <Button variant="scout">
            <Plus className="w-4 h-4 mr-2" />
            New Event
          </Button>
        </Link>
      </div>

      {events.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Calendar className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No events yet</h3>
            <p className="text-neutral-600 mb-6">Create your first event to get started.</p>
            <Link href="/app/admin/events/new">
              <Button variant="scout">Create Event</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Upcoming Events */}
          {upcomingEvents.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-neutral-900 mb-4 flex items-center gap-2">
                <Badge variant="scout">{upcomingEvents.length}</Badge>
                Upcoming Events
              </h2>
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <Card key={event.id} className="p-[0.5rem]">
                    <CardContent className="py-[0.5rem]">
                      <div className="flex flex-col md:flex-row md:items-start gap-3">
                        {/* Date */}
                        <div className="flex md:flex-col items-center gap-2 md:gap-0 md:w-16 flex-shrink-0 text-center">
                          <span className="text-2xl font-bold text-scout-600 leading-none">
                            {new Date(event.startDatetime).getDate()}
                          </span>
                          <span className="text-xs text-neutral-500 uppercase leading-tight">
                            {new Date(event.startDatetime).toLocaleDateString('en-US', {
                              month: 'short',
                            })}
                          </span>
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <h3 className="font-semibold text-neutral-900 leading-tight">{event.title}</h3>
                              <Badge variant={event.visibility === 'public' ? 'scout' : 'default'}>
                                {event.visibility === 'public' ? 'Public' : 'Members'}
                              </Badge>
                            </div>
                            {/* Actions — top right, across from the date */}
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <EventNotifyNonRsvpButton eventId={event.id} />
                              <Link href={`/app/admin/events/${event.id}/edit`}>
                                <Button variant="ghost" size="sm">
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Link href={`/app/admin/events/${event.id}/roster`}>
                                <Button variant="secondary" size="sm">
                                  Roster
                                </Button>
                              </Link>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500">
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {formatTime(event.startDatetime)}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {event.locationText}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {event._count.rsvps} going
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Past Events */}
          {pastEvents.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-neutral-500 mb-2">
                Past Events ({pastEvents.length})
              </h2>
              <div className="space-y-3">
                {pastEvents.slice(0, 5).map((event) => (
                  <Card key={event.id} className="opacity-75 p-[0.5rem]">
                    <CardContent className="py-[0.5rem]">
                      <div className="flex items-center gap-3">
                        {/* Date — same layout as upcoming, greyed out */}
                        <div className="flex md:flex-col items-center gap-2 md:gap-0 md:w-16 flex-shrink-0 text-center">
                          <span className="text-2xl font-bold text-neutral-400 leading-none">
                            {new Date(event.startDatetime).getDate()}
                          </span>
                          <span className="text-xs text-neutral-400 uppercase leading-tight">
                            {new Date(event.startDatetime).toLocaleDateString('en-US', {
                              month: 'short',
                            })}
                          </span>
                        </div>

                        {/* Title + attended count */}
                        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <h3 className="font-medium text-neutral-600 truncate leading-tight">
                            {event.title}
                          </h3>
                          <span className="text-sm text-neutral-400">
                            {event._count.rsvps} attended
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Link href={`/app/events/${event.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </Link>
                          <Link href={`/app/admin/events/${event.id}/roster`}>
                            <Button variant="secondary" size="sm">
                              Roster
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
