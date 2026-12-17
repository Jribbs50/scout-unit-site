/**
 * DELETE /api/roster/archived/[id]/permanent-delete
 * Permanently delete an archived member (second layer of deletion)
 * Requires double confirmation - for members who left on bad terms
 * Only ADMIN_LEADER can permanently delete archived members
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isAdminLeader } from '@/lib/rbac-v2'
import { MembershipStatus } from '@prisma/client'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isAdminLeader(roles)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin Leader access required' },
        { status: 403 }
      )
    }

    const membershipId = params.id

    // Get the archived membership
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

    // Can only permanently delete ARCHIVED members
    if (membership.status !== MembershipStatus.ARCHIVED) {
      return NextResponse.json(
        {
          error: 'Can only permanently delete archived members',
          message:
            'This member is not archived. Archive them first before permanent deletion.',
        },
        { status: 400 }
      )
    }

    // Permanently delete everything (except audit logs)
    await prisma.$transaction(async (tx) => {
      const personId = membership.person.id

      // Check if person has other memberships
      const otherMemberships = await tx.familyMembership.count({
        where: {
          personId,
          id: { not: membershipId },
        },
      })

      // Delete the membership
      await tx.familyMembership.delete({
        where: { id: membershipId },
      })

      // If no other memberships, permanently delete person and user
      if (otherMemberships === 0) {
        // Get all users associated with this person
        const users = await tx.user.findMany({
          where: { personId },
        })

        // Clean up each user
        for (const user of users) {
          // Delete user roles
          await tx.userRole_New.deleteMany({
            where: { userId: user.id },
          })

          // Delete sessions
          await tx.session.deleteMany({
            where: { userId: user.id },
          })

          // Delete accounts
          await tx.account.deleteMany({
            where: { userId: user.id },
          })

          // Soft delete user (can't hard delete due to audit logs)
          await tx.user.update({
            where: { id: user.id },
            data: {
              email: `permanently_deleted_${user.id}@temp.local`,
              personId: null,
              isActive: false,
            },
          })
        }

        // Delete person record
        await tx.person.delete({
          where: { id: personId },
        })
      }

      // Log the permanent deletion
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'MEMBERSHIP_PERMANENTLY_DELETED',
          targetType: 'PERSON',
          targetId: membership.person.id,
          metadata: {
            personName: `${membership.person.firstName} ${membership.person.lastName}`,
            personEmail: membership.person.email,
            familyName: membership.familyGroup.name,
            memberType: membership.type,
            reason: 'Permanent deletion from archive - member left troop',
          },
        },
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Member permanently deleted',
    })
  } catch (error) {
    console.error('Error permanently deleting member:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
