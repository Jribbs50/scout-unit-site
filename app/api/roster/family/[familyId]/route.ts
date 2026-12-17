/**
 * PUT /api/roster/family/[familyId]
 * Update family group details
 * Admin-only endpoint
 *
 * DELETE /api/roster/family/[familyId]
 * Delete family group (only if no members)
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, MembershipStatus } from '@prisma/client'
import { z } from 'zod'

const updateFamilySchema = z.object({
  name: z.string().min(1, 'Family name is required').optional(),
  primaryLastName: z.string().optional(),
})

export async function PUT(request: NextRequest, { params }: { params: { familyId: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can update families
    if (!rosterAuth.canEditRoster(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const { familyId } = params
    const body = await request.json()
    const validation = updateFamilySchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const updateData = validation.data

    // Check if family exists
    const existingFamily = await prisma.familyGroup.findUnique({
      where: { id: familyId },
    })

    if (!existingFamily) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    // Update family
    const family = await prisma.familyGroup.update({
      where: { id: familyId },
      data: updateData,
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.FAMILY_UPDATED,
        targetType: 'FamilyGroup',
        targetId: family.id,
        metadata: {
          updates: updateData,
          previousValues: {
            name: existingFamily.name,
            primaryLastName: existingFamily.primaryLastName,
          },
        },
      },
    })

    return NextResponse.json({
      family: {
        id: family.id,
        name: family.name,
        primaryLastName: family.primaryLastName,
      },
      message: 'Family group updated successfully',
    })
  } catch (error) {
    console.error('Error updating family:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { familyId: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can delete families
    if (!rosterAuth.canEditRoster(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const { familyId } = params

    // Check if family has active members
    const memberCount = await prisma.familyMembership.count({
      where: {
        familyGroupId: familyId,
        status: MembershipStatus.ACTIVE,
      },
    })

    if (memberCount > 0) {
      return NextResponse.json(
        {
          error: 'Cannot delete family with active members',
          message: 'Remove all members before deleting the family',
        },
        { status: 400 }
      )
    }

    // Get family name before deletion
    const family = await prisma.familyGroup.findUnique({
      where: { id: familyId },
    })

    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    // Delete family and create audit log in a transaction
    await prisma.$transaction([
      prisma.familyGroup.delete({
        where: { id: familyId },
      }),
      prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: AuditAction.FAMILY_DELETED,
          targetType: 'FamilyGroup',
          targetId: familyId,
          metadata: {
            familyName: family.name,
          },
        },
      }),
    ])

    return NextResponse.json({
      message: 'Family group deleted successfully',
    })
  } catch (error) {
    console.error('Error deleting family:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
