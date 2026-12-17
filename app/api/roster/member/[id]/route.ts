/**
 * PUT /api/roster/member/[id]
 * Update family membership (change family assignment)
 * Only ADMIN_LEADER can update members
 *
 * DELETE /api/roster/member/[id]
 * Soft delete a family member (scout or adult)
 * Only ADMIN_LEADER can delete members
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isAdminLeader } from '@/lib/rbac-v2'
import { MembershipStatus } from '@prisma/client'
import { z } from 'zod'

const updateMemberSchema = z.object({
  familyGroupId: z.string().min(1, 'Family ID is required'),
})

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isAdminLeader(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const memberId = params.id
    const body = await request.json()
    const validation = updateMemberSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    // Get existing membership
    const existingMembership = await prisma.familyMembership.findUnique({
      where: { id: memberId },
      include: {
        person: true,
        familyGroup: true,
      },
    })

    if (!existingMembership) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Verify new family exists
    const newFamily = await prisma.familyGroup.findUnique({
      where: { id: validation.data.familyGroupId },
    })

    if (!newFamily) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    // Update membership
    const membership = await prisma.familyMembership.update({
      where: { id: memberId },
      data: {
        familyGroupId: validation.data.familyGroupId,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'MEMBERSHIP_ACTIVATED',
        targetType: 'MEMBERSHIP',
        targetId: memberId,
        metadata: {
          personName: `${existingMembership.person.firstName} ${existingMembership.person.lastName}`,
          previousFamily: existingMembership.familyGroup.name,
          newFamily: newFamily.name,
        },
      },
    })

    return NextResponse.json({
      membership,
      message: 'Family assignment updated successfully',
    })
  } catch (error) {
    console.error('Error updating member:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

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
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const memberId = params.id

    // Get the membership
    const membership = await prisma.familyMembership.findUnique({
      where: { id: memberId },
      include: {
        person: true,
        familyGroup: true,
      },
    })

    if (!membership) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Check if target is an admin leader - prevent deletion for safety
    const targetUser = await prisma.user.findFirst({
      where: { personId: membership.person.id },
      include: {
        roles: {
          select: { role: true },
        },
      },
    })

    if (targetUser) {
      const targetRoles = targetUser.roles.map((r) => r.role)
      if (targetRoles.includes('ADMIN_LEADER')) {
        return NextResponse.json(
          {
            error: 'Cannot delete admin leaders',
            message:
              'Admin leaders cannot be deleted for safety. Remove their admin role first if needed.',
          },
          { status: 403 }
        )
      }
    }

    // Determine deletion type:
    // - If membership was ACTIVE or has activatedAt, this user accepted invite → ARCHIVE
    // - If membership is PENDING and never activated → HARD DELETE
    const wasActive = membership.status === MembershipStatus.ACTIVE || membership.activatedAt

    if (wasActive) {
      // ARCHIVE PATH: Keep person/membership for history, deactivate user account
      await prisma.$transaction(async (tx) => {
        // Archive the membership
        await tx.familyMembership.update({
          where: { id: memberId },
          data: { status: MembershipStatus.ARCHIVED },
        })

        // Check if person has any other active memberships
        const otherActiveMemberships = await tx.familyMembership.count({
          where: {
            personId: membership.person.id,
            status: MembershipStatus.ACTIVE,
            id: { not: memberId },
          },
        })

        // If no other active memberships, mark person and user as archived (soft delete)
        if (otherActiveMemberships === 0) {
          await tx.person.update({
            where: { id: membership.person.id },
            data: { isActive: false },
          })

          // Deactivate the user account (soft delete - prevents login)
          await tx.user.updateMany({
            where: { personId: membership.person.id },
            data: { isActive: false },
          })
        }

        // Log the action
        await tx.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'MEMBERSHIP_ARCHIVED',
            targetType: 'MEMBERSHIP',
            targetId: memberId,
            metadata: {
              personName: `${membership.person.firstName} ${membership.person.lastName}`,
              familyName: membership.familyGroup.name,
              memberType: membership.type,
              userAccountDeactivated: otherActiveMemberships === 0,
            },
          },
        })
      })

      return NextResponse.json({
        success: true,
        message: 'Member archived successfully.',
      })
    } else {
      // HARD DELETE PATH: Remove everything (pending invite with wrong info)
      await prisma.$transaction(async (tx) => {
        // Check if person has other memberships
        const otherMemberships = await tx.familyMembership.count({
          where: {
            personId: membership.person.id,
            id: { not: memberId },
          },
        })

        // Delete the membership
        await tx.familyMembership.delete({
          where: { id: memberId },
        })

        // If no other memberships, delete person and soft-delete user
        if (otherMemberships === 0) {
          // Soft-delete user if exists (can't hard delete due to audit log references)
          const existingUsers = await tx.user.findMany({
            where: { personId: membership.person.id },
          })

          for (const user of existingUsers) {
            // Delete user roles
            await tx.userRole_New.deleteMany({
              where: { userId: user.id },
            })

            // Delete NextAuth sessions
            await tx.session.deleteMany({
              where: { userId: user.id },
            })

            // Delete NextAuth accounts
            await tx.account.deleteMany({
              where: { userId: user.id },
            })

            // Soft delete: archive email and clear personId
            await tx.user.update({
              where: { id: user.id },
              data: {
                email: `deleted_${user.id}@temp.local`,
                personId: null,
                isActive: false,
              },
            })
          }

          // Delete person
          await tx.person.delete({
            where: { id: membership.person.id },
          })
        }

        // Log the action
        await tx.auditLog.create({
          data: {
            userId: session.user.id,
            action: 'MEMBERSHIP_DEACTIVATED',
            targetType: 'PERSON',
            targetId: membership.person.id,
            metadata: {
              personName: `${membership.person.firstName} ${membership.person.lastName}`,
              familyName: membership.familyGroup.name,
              memberType: membership.type,
              reason: 'Never accepted invite - hard deleted',
            },
          },
        })
      })

      return NextResponse.json({
        success: true,
        message: 'Member deleted permanently (never activated).',
      })
    }
  } catch (error) {
    console.error('Error deleting member:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
