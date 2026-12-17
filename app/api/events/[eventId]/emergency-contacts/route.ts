/**
 * POST /api/events/[eventId]/emergency-contacts
 *
 * Confirms the two emergency contacts for one attendee on one campout. The
 * values are stored as a snapshot so the roster keeps showing who was reachable
 * that weekend even after the family edits their saved contacts.
 *
 * Adult-only: scouts never see or set emergency contacts. An adult may confirm
 * for themselves or for a member of their own family.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles } from '@/lib/rbac'
import { eventEmergencyContactSchema } from '@/lib/validations'
import { canManageEmergencyContacts, canConfirmForAttendee } from '@/lib/emergency-contacts'
import { requiresEmergencyContacts } from '@/lib/event-approval'
import { hasEventStarted } from '@/lib/utils'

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
    if (!canManageEmergencyContacts(roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { eventId } = await context.params
    const parsed = eventEmergencyContactSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid request' },
        { status: 400 }
      )
    }

    const { attendeeUserId, contact1, contact2 } = parsed.data

    const event = await prisma.event.findUnique({ where: { id: eventId } })
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (!requiresEmergencyContacts(event)) {
      return NextResponse.json(
        { error: 'This event does not collect emergency contacts' },
        { status: 400 }
      )
    }

    if (hasEventStarted(event.startDatetime)) {
      return NextResponse.json({ error: 'This event has already started' }, { status: 400 })
    }

    if (!(await canConfirmForAttendee(session.user.id, attendeeUserId))) {
      return NextResponse.json(
        { error: 'You can only set emergency contacts for yourself or your family' },
        { status: 403 }
      )
    }

    const snapshot = {
      contact1Name: contact1.name,
      contact1Phone: contact1.phone,
      contact1Relationship: contact1.relationship,
      contact2Name: contact2.name,
      contact2Phone: contact2.phone,
      contact2Relationship: contact2.relationship,
      confirmedById: session.user.id,
      confirmedAt: new Date(),
    }

    const record = await prisma.eventEmergencyContact.upsert({
      where: { eventId_attendeeUserId: { eventId, attendeeUserId } },
      update: snapshot,
      create: { eventId, attendeeUserId, ...snapshot },
    })

    return NextResponse.json({ success: true, emergencyContacts: record })
  } catch (error) {
    console.error('Error confirming emergency contacts:', error)
    return NextResponse.json(
      { error: 'Failed to save emergency contacts' },
      { status: 500 }
    )
  }
}
