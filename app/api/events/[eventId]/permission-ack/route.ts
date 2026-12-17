import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { hasPermission } from '@/lib/rbac'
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

    // Only parents and leaders can acknowledge permissions
    if (!hasPermission(session.user.role, 'permission_ack')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { eventId } = await context.params
    const body = await request.json()

    if (!body.acknowledged) {
      return NextResponse.json({ error: 'Acknowledgment required' }, { status: 400 })
    }

    // Check if event exists
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (hasEventStarted(event.startDatetime)) {
      return NextResponse.json({ error: 'This event has already started' }, { status: 400 })
    }

    const scoutUserId = body.scoutUserId || null

    // If scoutUserId provided, validate parent-scout family relationship
    if (scoutUserId) {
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
        return NextResponse.json({ error: 'You can only acknowledge permissions for scouts in your family' }, { status: 403 })
      }
    }

    // Get IP address
    const forwardedFor = request.headers.get('x-forwarded-for')
    const ipAddress = forwardedFor?.split(',')[0] || request.headers.get('x-real-ip') || null

    // Upsert permission acknowledgment (per parent + scout combination)
    const existing = await prisma.eventPermissionAck.findFirst({
      where: {
        eventId,
        parentUserId: session.user.id,
        scoutUserId,
      },
    })

    const ack = existing
      ? await prisma.eventPermissionAck.update({
          where: { id: existing.id },
          data: {
            acknowledgedAt: new Date(),
            ipAddress,
          },
        })
      : await prisma.eventPermissionAck.create({
          data: {
            eventId,
            parentUserId: session.user.id,
            scoutUserId,
            ipAddress,
          },
        })

    return NextResponse.json({ success: true, ack })
  } catch (error) {
    console.error('Permission ack error:', error)
    return NextResponse.json({ error: 'Failed to acknowledge permission' }, { status: 500 })
  }
}
