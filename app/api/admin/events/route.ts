import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { eventSchema } from '@/lib/validations'
import { sendEventNotificationBatch } from '@/lib/email'
import { getBaseUrl } from '@/lib/url-utils'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session?.user?.id) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }


    const roles = await getUserRoles(session.user.id)

    if (!isLeader(roles)) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }

    const body = await request.json()
    const sendEmail: boolean = body.sendEmail !== false
    const validatedData = eventSchema.parse(body)

    const event = await prisma.event.create({
      data: {
        title: validatedData.title,
        startDatetime: new Date(validatedData.startDatetime),
        endDatetime: validatedData.endDatetime ? new Date(validatedData.endDatetime) : null,
        locationText: validatedData.locationText,
        category: validatedData.category,
        costAmount: validatedData.costAmount || null,
        description: validatedData.description || null,
        packingNotes: validatedData.packingNotes || null,
        visibility: validatedData.visibility,
        rsvpRequired: validatedData.rsvpRequired,
        sendReminderEmail: validatedData.sendReminderEmail,
        reminderOffsetHours: validatedData.reminderOffsetHours,
        createdById: session.user.id,
      },
    })

    // Send email notifications to subscribed users (async, don't block response)
    if (!sendEmail) {
      console.log('Event created. Email notifications skipped by creator.')
      return NextResponse.json({ success: true, event })
    }

    const baseUrl = getBaseUrl(request)
    const eventUrl = `${baseUrl}/app/events/${event.id}`

    const subscribedUsers = await prisma.user.findMany({
      where: { isActive: true, subscribeToEvents: true },
      select: { email: true, calendarToken: true },
    })

    const eventDate = new Date(validatedData.startDatetime).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })

    console.log(`Event created. Sending notifications to ${subscribedUsers.length} subscribed users.`)

    await sendEventNotificationBatch({
      users: subscribedUsers,
      eventTitle: event.title,
      eventDate,
      eventLocation: event.locationText || undefined,
      eventUrl,
      baseUrl,
    })

    return NextResponse.json({ success: true, event })
  } catch (error) {
    console.error('Create event error:', error)
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
  }
}
