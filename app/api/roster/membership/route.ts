/**
 * POST /api/roster/membership
 * Add a person to a family group
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, MembershipType, MembershipStatus } from '@prisma/client'
import { z } from 'zod'

const createMembershipSchema = z.object({
  familyGroupId: z.string().uuid('Invalid family group ID'),
  personId: z.string().uuid('Invalid person ID'),
  type: z.enum(['SCOUT', 'ADULT']),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can manage memberships
    if (!rosterAuth.canEditRoster(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = createMembershipSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { familyGroupId, personId, type } = validation.data

    // Check if family exists
    const family = await prisma.familyGroup.findUnique({
      where: { id: familyGroupId },
    })

    if (!family) {
      return NextResponse.json({ error: 'Family group not found' }, { status: 404 })
    }

    // Check if person exists
    const person = await prisma.person.findUnique({
      where: { id: personId },
    })

    if (!person) {
      return NextResponse.json({ error: 'Person not found' }, { status: 404 })
    }

    // Check if membership already exists
    const existingMembership = await prisma.familyMembership.findUnique({
      where: {
        familyGroupId_personId: {
          familyGroupId,
          personId,
        },
      },
    })

    if (existingMembership) {
      if (existingMembership.status === MembershipStatus.ACTIVE) {
        return NextResponse.json(
          { error: 'Person is already a member of this family' },
          { status: 400 }
        )
      }
      // Reactivate inactive membership
      const membership = await prisma.familyMembership.update({
        where: { id: existingMembership.id },
        data: {
          status: MembershipStatus.ACTIVE,
          type,
          activatedAt: new Date(),
        },
      })

      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: AuditAction.MEMBERSHIP_ACTIVATED,
          targetType: 'FamilyMembership',
          targetId: membership.id,
          metadata: {
            familyGroupId,
            personId,
            type,
            reactivated: true,
          },
        },
      })

      return NextResponse.json({
        membership,
        message: 'Membership reactivated successfully',
      })
    }

    // Create new membership
    const membership = await prisma.familyMembership.create({
      data: {
        familyGroupId,
        personId,
        type,
        status: MembershipStatus.ACTIVE,
        activatedAt: new Date(),
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.MEMBERSHIP_CREATED,
        targetType: 'FamilyMembership',
        targetId: membership.id,
        metadata: {
          familyGroupId,
          familyName: family.name,
          personId,
          personName: `${person.firstName} ${person.lastName}`,
          type,
        },
      },
    })

    return NextResponse.json(
      {
        membership,
        message: 'Person added to family successfully',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating membership:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
