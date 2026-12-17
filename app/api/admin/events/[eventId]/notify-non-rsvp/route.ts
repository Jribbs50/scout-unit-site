/**
 * POST /api/admin/events/[eventId]/notify-non-rsvp
 * Email everyone subscribed to event emails who has not submitted any RSVP for this event.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { sendEventNonRsvpNudgeBatch } from '@/lib/email'
import { getBaseUrl } from '@/lib/url-utils'
import { isEventPast } from '@/lib/utils'

interface RouteContext {
  params: Promise<{ eventId: string }>
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eventId } = await context.params

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (isEventPast(event.startDatetime, event.endDatetime)) {
      return NextResponse.json(
        { error: 'Cannot send RSVP reminders for past events' },
        { status: 400 }
      )
    }

    const existingRsvps = await prisma.eventRsvp.findMany({
      where: { eventId },
      select: { userId: true },
    })
    const rsvpdIds = existingRsvps.map((r) => r.userId)

    const recipients = await prisma.user.findMany({
      where: {
        isActive: true,
        subscribeToEvents: true,
        ...(rsvpdIds.length > 0 ? { id: { notIn: rsvpdIds } } : {}),
      },
      select: { email: true, calendarToken: true },
    })

    if (recipients.length === 0) {
      return NextResponse.json({
        success: true,
        sent: 0,
        message:
          rsvpdIds.length === 0
            ? 'No subscribed members to notify (or everyone is opted out of event emails).'
            : 'Everyone who receives event emails has already submitted an RSVP.',
      })
    }

    const baseUrl = getBaseUrl(request)
    const eventUrl = `${baseUrl}/app/events/${event.id}`
    const eventDate = event.startDatetime.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })

    const ok = await sendEventNonRsvpNudgeBatch({
      users: recipients,
      eventTitle: event.title,
      eventDate,
      eventLocation: event.locationText || undefined,
      eventUrl,
      baseUrl,
    })

    if (!ok) {
      return NextResponse.json(
        { error: 'Failed to send one or more emails. Try again.' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      sent: recipients.length,
      message: `Sent RSVP reminder to ${recipients.length} subscriber${recipients.length === 1 ? '' : 's'}.`,
    })
  } catch (error) {
    console.error('notify-non-rsvp error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
