import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { eventSchema } from '@/lib/validations'

interface RouteContext {
  params: Promise<{ eventId: string }>
}

export async function PUT(request: NextRequest, context: RouteContext) {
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
    const body = await request.json()
    const validatedData = eventSchema.parse(body)

    const existing = await prisma.event.findUnique({ where: { id: eventId } })
    if (!existing) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    const event = await prisma.event.update({
      where: { id: eventId },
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
        ...(existing.reminderSentAt
          ? {}
          : {
              sendReminderEmail: validatedData.sendReminderEmail,
              reminderOffsetHours: validatedData.reminderOffsetHours,
            }),
      },
    })

    return NextResponse.json({ success: true, event })
  } catch (error) {
    console.error('Update event error:', error)
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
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

    await prisma.event.delete({
      where: { id: eventId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete event error:', error)
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 })
  }
}
