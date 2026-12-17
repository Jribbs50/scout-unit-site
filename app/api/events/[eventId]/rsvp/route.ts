import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, hasRole } from '@/lib/rbac'
import { rsvpSchema } from '@/lib/validations'
import { sendScoutRsvpNotificationBatch } from '@/lib/email'
import { getBaseUrl } from '@/lib/url-utils'
import { formatDateTime, hasEventStarted } from '@/lib/utils'
import { requiresParentApproval } from '@/lib/event-approval'
import { getParentContactsForScout } from '@/lib/family'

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

    const parsed = rsvpSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid request' }, { status: 400 })
    }
    const validatedData = parsed.data

    // Check if event exists and hasn't started
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (hasEventStarted(event.startDatetime)) {
      return NextResponse.json({ error: 'This event has already started' }, { status: 400 })
    }

    // Determine who this RSVP is for
    const forUserId = validatedData.forUserId
    let targetUserId = session.user.id

    // Scouts can RSVP to meetings themselves; campouts and other paid events
    // need a parent to approve or deny first, because the family is funding it.
    const roles = await getUserRoles(session.user.id)
    const isScout = hasRole(roles, 'SCOUT')
    const needsParentApproval = requiresParentApproval(event)
    let parentConfirmed = !isScout || !needsParentApproval

    if (forUserId) {
      // Parent RSVPing for a scout - validate family relationship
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
        where: { id: forUserId },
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
        return NextResponse.json({ error: 'You can only RSVP for scouts in your family' }, { status: 403 })
      }

      targetUserId = forUserId
      parentConfirmed = true
    }

    // Upsert RSVP
    const rsvp = await prisma.eventRsvp.upsert({
      where: {
        eventId_userId: {
          eventId,
          userId: targetUserId,
        },
      },
      update: {
        status: validatedData.status,
        needRide: validatedData.needRide,
        canDrive: validatedData.canDrive,
        submittedById: session.user.id,
        parentConfirmed,
      },
      create: {
        eventId,
        userId: targetUserId,
        submittedById: session.user.id,
        parentConfirmed,
        status: validatedData.status,
        needRide: validatedData.needRide,
        canDrive: validatedData.canDrive,
      },
    })

    // Tell the scout's parents an approval is waiting on them. The weekly
    // reminder cron takes over from here until one of them responds.
    if (isScout && !parentConfirmed) {
      try {
        const parents = await getParentContactsForScout(targetUserId)
        const baseUrl = getBaseUrl(request)

        const ok = await sendScoutRsvpNotificationBatch({
          parents,
          scoutName: session.user.name,
          eventTitle: event.title,
          eventDate: formatDateTime(event.startDatetime),
          eventCost: event.costAmount,
          rsvpStatus: validatedData.status,
          eventUrl: `${baseUrl}/app/events/${eventId}`,
        })

        if (!ok) {
          console.error(
            `[rsvp] Approval notification failed for scout ${targetUserId} on event ${eventId}`
          )
        }
      } catch (emailError) {
        // Don't fail the RSVP if email fails
        console.error('Error sending scout RSVP notification:', emailError)
      }
    }

    return NextResponse.json({ success: true, rsvp })
  } catch (error) {
    console.error('RSVP error:', error)
    return NextResponse.json({ error: 'Failed to update RSVP' }, { status: 500 })
  }
}
