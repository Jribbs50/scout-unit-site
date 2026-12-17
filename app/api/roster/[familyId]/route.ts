/**
 * GET /api/roster/[familyId]
 * Get specific family details
 * - Leaders/Admin: Can view any family
 * - Parents/Scouts: Can only view their own family
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { MembershipStatus } from '@prisma/client'

export async function GET(request: NextRequest, { params }: { params: { familyId: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { familyId } = params

    // Check if user can view this family
    const canView = await rosterAuth.canViewFamily(session.user.id, familyId)
    if (!canView) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const roles = await getUserRoles(session.user.id)

    const family = await prisma.familyGroup.findUnique({
      where: { id: familyId },
      include: {
        memberships: {
          where: {
            status: MembershipStatus.ACTIVE,
          },
          include: {
            person: {
              include: {
                user: {
                  select: {
                    id: true,
                    email: true,
                    isActive: true,
                    roles: {
                      select: {
                        role: true,
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: [
            { type: 'asc' },
            { person: { lastName: 'asc' } },
            { person: { firstName: 'asc' } },
          ],
        },
      },
    })

    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    const familyData = {
      id: family.id,
      name: family.name,
      primaryLastName: family.primaryLastName,
      members: family.memberships.map((membership) => ({
        id: membership.id,
        type: membership.type,
        person: {
          id: membership.person.id,
          firstName: membership.person.firstName,
          lastName: membership.person.lastName,
          email: membership.person.email,
          phone: membership.person.phone,
          dateOfBirth: membership.person.dateOfBirth,
          isActive: membership.person.isActive,
        },
        user: membership.person.user
          ? {
              id: membership.person.user.id,
              email: membership.person.user.email,
              isActive: membership.person.user.isActive,
              roles: membership.person.user.roles.map((r) => r.role),
            }
          : null,
      })),
      canEdit: rosterAuth.canEditRoster(roles),
    }

    return NextResponse.json(familyData)
  } catch (error) {
    console.error('Error fetching family:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
