import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { confirmRsvpSchema } from '@/lib/validations'
import { hasEventStarted } from '@/lib/utils'

interface RouteContext {
  params: Promise<{ eventId: string }>
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eventId } = await context.params
    const body = await request.json()

    const parsed = confirmRsvpSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid request' }, { status: 400 })
    }

    const { scoutUserId, status } = parsed.data

    // Check event exists and hasn't started
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (hasEventStarted(event.startDatetime)) {
      return NextResponse.json({ error: 'This event has already started' }, { status: 400 })
    }

    // Validate parent-scout family relationship
    const parentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { personId: true },
    })

    if (!parentUser?.personId) {
      return NextResponse.json({ error: 'Parent record not found' }, { status: 404 })
    }

    // Get parent's family memberships
    const parentFamilies = await prisma.familyMembership.findMany({
      where: {
        personId: parentUser.personId,
        status: 'ACTIVE',
      },
      select: { familyGroupId: true },
    })

    const familyGroupIds = parentFamilies.map((f) => f.familyGroupId)

    if (familyGroupIds.length === 0) {
      return NextResponse.json({ error: 'Parent not in any active family' }, { status: 403 })
    }

    // Check if scout is in any of the same families
    const scoutUser = await prisma.user.findUnique({
      where: { id: scoutUserId },
      include: {
        person: {
          include: {
            familyMemberships: {
              where: {
                familyGroupId: { in: familyGroupIds },
                status: 'ACTIVE',
                type: 'SCOUT',
              },
            },
          },
        },
      },
    })

    if (!scoutUser?.person?.familyMemberships || scoutUser.person.familyMemberships.length === 0) {
      return NextResponse.json({ error: 'You can only confirm RSVPs for scouts in your family' }, { status: 403 })
    }

    // Upsert the RSVP with parent confirmation
    const rsvp = await prisma.eventRsvp.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId: scoutUserId,
        },
      },
      update: {
        status,
        submittedById: session.user.id,
        parentConfirmed: true,
      },
      create: {
        eventId,
        userId: scoutUserId,
        submittedById: session.user.id,
        parentConfirmed: true,
        status,
      },
    })

    return NextResponse.json({ success: true, rsvp })
  } catch (error) {
    console.error('RSVP confirm error:', error)
    return NextResponse.json({ error: 'Failed to confirm RSVP' }, { status: 500 })
  }
}
