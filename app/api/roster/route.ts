/**
 * GET /api/roster
 * Returns roster data based on user role:
 * - Leaders/Admin: All families with members
 * - Parents/Scouts: Own family only
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth, isLeader, isParent, isScout } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { MembershipStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Leaders can view all families
    if (rosterAuth.canViewFullRoster(roles)) {
      const families = await prisma.familyGroup.findMany({
        include: {
          memberships: {
            where: {
              status: {
                in: [MembershipStatus.ACTIVE, MembershipStatus.PENDING],
              },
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
              { type: 'asc' }, // Adults first, then scouts
              { person: { lastName: 'asc' } },
              { person: { firstName: 'asc' } },
            ],
          },
        },
        orderBy: {
          primaryLastName: 'asc',
        },
      })

      // Transform data for frontend
      const rosterData = families.map((family) => ({
        id: family.id,
        name: family.name,
        primaryLastName: family.primaryLastName,
        members: family.memberships.map((membership) => ({
          id: membership.id,
          type: membership.type,
          status: membership.status,
          invitedEmail: membership.invitedEmail,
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
      }))

      return NextResponse.json({
        families: rosterData,
        canEdit: rosterAuth.canEditRoster(roles),
      })
    }

    // Parents can view all active adults
    if (isParent(roles)) {
      const memberships = await prisma.familyMembership.findMany({
        where: { type: 'ADULT', status: MembershipStatus.ACTIVE },
        include: { person: true },
        orderBy: [{ person: { lastName: 'asc' } }, { person: { firstName: 'asc' } }],
      })
      return NextResponse.json({
        viewType: 'adults',
        members: memberships.map((m) => ({
          id: m.id,
          firstName: m.person.firstName,
          lastName: m.person.lastName,
          email: m.person.email,
          phone: m.person.phone,
        })),
      })
    }

    // Scouts can view all active scouts
    if (isScout(roles)) {
      const memberships = await prisma.familyMembership.findMany({
        where: { type: 'SCOUT', status: MembershipStatus.ACTIVE },
        include: { person: true },
        orderBy: [{ person: { lastName: 'asc' } }, { person: { firstName: 'asc' } }],
      })
      return NextResponse.json({
        viewType: 'scouts',
        members: memberships.map((m) => ({
          id: m.id,
          firstName: m.person.firstName,
          lastName: m.person.lastName,
          email: m.person.email,
          phone: m.person.phone,
        })),
      })
    }

    // User has no appropriate role
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
  } catch (error) {
    console.error('Error fetching roster:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
