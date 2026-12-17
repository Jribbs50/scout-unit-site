import { Metadata } from 'next'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, hasRole } from '@/lib/rbac'
import { formatDate, formatDateTime, getEventCategoryLabel, eventCurrentlyListedWhere } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar, FileText, ArrowRight, Bell, CheckCircle } from 'lucide-react'
import { getSiteSetupState } from '@/lib/site-settings'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Your member dashboard.',
}

async function getUpcomingEvents(userId: string, limit?: number) {
  try {
    const events = await prisma.event.findMany({
      where: eventCurrentlyListedWhere(),
      orderBy: { startDatetime: 'asc' },
      ...(limit ? { take: limit } : {}),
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
    return events
  } catch {
    return []
  }
}

async function getScoutActionData(userId: string) {
  try {
    // Get the user's person record
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { personId: true },
    })

    if (!user?.personId) return { scouts: [], scoutRsvps: [] }

    // Get all family groups this person belongs to
    const familyMemberships = await prisma.familyMembership.findMany({
      where: {
        personId: user.personId,
        status: 'ACTIVE',
      },
      select: { familyGroupId: true },
    })

    if (familyMemberships.length === 0) return { scouts: [], scoutRsvps: [] }

    const familyGroupIds = familyMemberships.map((m) => m.familyGroupId)

    // Get all scout members from these families
    const scoutMemberships = await prisma.familyMembership.findMany({
      where: {
        familyGroupId: { in: familyGroupIds },
        type: 'SCOUT',
        status: 'ACTIVE',
        person: {
          user: {
            isActive: true,
          },
        },
      },
      include: {
        person: {
          include: {
            user: {
              select: { id: true, displayName: true },
            },
          },
        },
      },
    })

    const scouts = scoutMemberships
      .filter((m) => m.person.user)
      .map((m) => ({
        id: m.person.user!.id,
        displayName: m.person.user!.displayName,
      }))

    if (scouts.length === 0) return { scouts: [], scoutRsvps: [] }

    const scoutIds = scouts.map((s) => s.id)

    // Get all scout RSVPs for upcoming events
    const scoutRsvps = await prisma.eventRsvp.findMany({
      where: {
        userId: { in: scoutIds },
        event: eventCurrentlyListedWhere(),
      },
      select: {
        userId: true,
        eventId: true,
        status: true,
        parentConfirmed: true,
      },
    })

    return { scouts, scoutRsvps }
  } catch (error) {
    console.error('Error fetching scout action data:', error)
    return { scouts: [], scoutRsvps: [] }
  }
}

async function getRecentNews() {
  try {
    return await prisma.newsPost.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 3,
    })
  } catch {
    return []
  }
}

export default async function DashboardPage() {
  const session = await getSession()
  if (!session) return null

  const roles = await getUserRoles(session.user.id)
  const isParent = hasRole(roles, 'PARENT')
  const isLeader = hasRole(roles, 'LEADER') || hasRole(roles, 'ADMIN_LEADER')
  const isParentOrLeader = isParent || isLeader

  const [allEvents, upcomingEvents, news, scoutData] = await Promise.all([
    getUpcomingEvents(session.user.id),        // All events for action needed
    getUpcomingEvents(session.user.id, 5),     // Limited for upcoming display
    getRecentNews(),
    isParentOrLeader
      ? getScoutActionData(session.user.id)
      : Promise.resolve({ scouts: [] as { id: string; displayName: string }[], scoutRsvps: [] as { userId: string; eventId: string; status: string; parentConfirmed: boolean }[] }),
  ])

  const scoutNameMap = new Map(scoutData.scouts.map((s) => [s.id, s.displayName]))

  // Check ALL future events for action needed (not just the first 5)
  // Build a list of action labels per event instead of a single priority label
  const eventsNeedingAction = allEvents.map((event) => {
    const rsvp = event.rsvps[0]
    const hasRsvp = !!rsvp
    const isGoing = rsvp?.status === 'going'
    const hasCost = event.costAmount && event.costAmount > 0

    // Parent's own permission/payment (scoutUserId is null)
    const hasOwnPermission = event.permissionAcks.some((a) => !a.scoutUserId)
    const hasOwnPayment = event.paymentMarks.some((p) => !p.scoutUserId)

    const actions: string[] = []

    // Parent/leader's own RSVP
    if (event.rsvpRequired && !hasRsvp) {
      actions.push('RSVP Needed')
    }

    // Parent/leader's own permission & payment (if going to a paid event)
    if (isParentOrLeader && isGoing && hasCost) {
      if (!hasOwnPermission) actions.push('Permission Needed')
      if (!hasOwnPayment) actions.push('Payment Needed')
    }

    // Scout-specific actions
    if (isParentOrLeader) {
      const eventScoutRsvps = scoutData.scoutRsvps.filter((r) => r.eventId === event.id)
      for (const sr of eventScoutRsvps) {
        const scoutName = scoutNameMap.get(sr.userId) || 'Scout'

        // Scout needs parent confirmation
        if (!sr.parentConfirmed) {
          actions.push(`Confirm ${scoutName}`)
        }

        // Scout confirmed going to paid event - check per-scout permission/payment
        if (sr.status === 'going' && sr.parentConfirmed && hasCost) {
          const hasScoutPermission = event.permissionAcks.some((a) => a.scoutUserId === sr.userId)
          const hasScoutPayment = event.paymentMarks.some((p) => p.scoutUserId === sr.userId)
          if (!hasScoutPermission) actions.push(`${scoutName} Permission`)
          if (!hasScoutPayment) actions.push(`${scoutName} Payment`)
        }
      }
    }

    return {
      ...event,
      actions,
      needsAction: actions.length > 0,
    }
  }).filter((event) => event.needsAction)

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
          Welcome back, {session.user.name.split(' ')[0]}
        </h1>
        <p className="text-neutral-600 mt-1">Here's what's happening with {(await getSiteSetupState()).settings.displayName}</p>
      </div>

      {/* Action Items */}
      {eventsNeedingAction.length > 0 && (
        <Card className="border-l-4 border-l-scout-500">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-scout-600" />
              <CardTitle>Action Needed</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {eventsNeedingAction.slice(0, 5).map((event) => (
                <Link
                  key={event.id}
                  href={`/app/events/${event.id}`}
                  className="flex items-center justify-between gap-3 p-3 bg-neutral-50 rounded-xl hover:bg-neutral-100 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900">{event.title}</p>
                    <p className="text-sm text-neutral-500">
                      {formatDate(event.startDatetime, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 justify-end flex-shrink-0">
                    {event.actions.map((action, i) => (
                      <Badge key={i} variant="warning" className="text-xs whitespace-nowrap">
                        {action}
                      </Badge>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upcoming Events */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-scout-600" />
              <CardTitle>Upcoming Events</CardTitle>
            </div>
            <Link href="/app/events">
              <Button variant="ghost" size="sm">
                View All
                <ArrowRight className="ml-1 w-4 h-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingEvents.length === 0 ? (
              <p className="text-neutral-500 text-center py-6">No upcoming events</p>
            ) : (
              <div className="space-y-4">
                {upcomingEvents.map((event) => {
                  const rsvp = event.rsvps[0]
                  return (
                    <Link
                      key={event.id}
                      href={`/app/events/${event.id}`}
                      className="block p-4 bg-neutral-50 rounded-xl hover:bg-neutral-100 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-neutral-900">{event.title}</p>
                            <Badge variant={event.category as any} className="text-xs">
                              {getEventCategoryLabel(event.category)}
                            </Badge>
                          </div>
                          <p className="text-sm text-neutral-500 mt-1">
                            {formatDateTime(event.startDatetime)}
                          </p>
                        </div>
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
                          <Badge variant="warning">RSVP</Badge>
                        ) : null}
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent News */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-scout-600" />
              <CardTitle>Recent News</CardTitle>
            </div>
            <Link href="/news">
              <Button variant="ghost" size="sm">
                View All
                <ArrowRight className="ml-1 w-4 h-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {news.length === 0 ? (
              <p className="text-neutral-500 text-center py-6">No news yet</p>
            ) : (
              <div className="space-y-4">
                {news.map((post) => (
                  <Link
                    key={post.id}
                    href={`/news/${post.slug}`}
                    className="block p-4 bg-neutral-50 rounded-xl hover:bg-neutral-100 transition-colors"
                  >
                    <p className="font-medium text-neutral-900 line-clamp-1">{post.title}</p>
                    <p className="text-sm text-neutral-500 mt-1">
                      {formatDate(post.publishedAt, { month: 'short', day: 'numeric' })}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link href="/app/documents">
          <Card interactive className="text-center py-6">
            <FileText className="w-8 h-8 text-scout-600 mx-auto mb-2" />
            <p className="font-medium text-neutral-900">Documents</p>
          </Card>
        </Link>
        <Link href="/app/resources">
          <Card interactive className="text-center py-6">
            <FileText className="w-8 h-8 text-scout-600 mx-auto mb-2" />
            <p className="font-medium text-neutral-900">Resources</p>
          </Card>
        </Link>
        <Link href="/app/events">
          <Card interactive className="text-center py-6">
            <Calendar className="w-8 h-8 text-scout-600 mx-auto mb-2" />
            <p className="font-medium text-neutral-900">All Events</p>
          </Card>
        </Link>
        <Link href="/calendar">
          <Card interactive className="text-center py-6">
            <Calendar className="w-8 h-8 text-scout-600 mx-auto mb-2" />
            <p className="font-medium text-neutral-900">Public Calendar</p>
          </Card>
        </Link>
      </div>
    </div>
  )
}
