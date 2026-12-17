/**
 * DELETE /api/roster/membership/[membershipId]
 * Remove a person from a family (deactivate membership)
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, MembershipStatus } from '@prisma/client'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { membershipId: string } }
) {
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

    const { membershipId } = params

    // Check if membership exists
    const membership = await prisma.familyMembership.findUnique({
      where: { id: membershipId },
      include: {
        person: true,
        familyGroup: true,
      },
    })

    if (!membership) {
      return NextResponse.json({ error: 'Membership not found' }, { status: 404 })
    }

    // Deactivate membership (soft delete)
    const updatedMembership = await prisma.familyMembership.update({
      where: { id: membershipId },
      data: {
        status: MembershipStatus.INACTIVE,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.MEMBERSHIP_UNLINKED,
        targetType: 'FamilyMembership',
        targetId: membership.id,
        metadata: {
          familyGroupId: membership.familyGroupId,
          familyName: membership.familyGroup.name,
          personId: membership.personId,
          personName: `${membership.person.firstName} ${membership.person.lastName}`,
          type: membership.type,
        },
      },
    })

    return NextResponse.json({
      message: 'Person removed from family successfully',
    })
  } catch (error) {
    console.error('Error removing membership:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
