/**
 * GET /api/roster/archived
 * Fetch all archived members
 * Only ADMIN_LEADER can view archived members
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isAdminLeader } from '@/lib/rbac-v2'
import { MembershipStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isAdminLeader(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    // Fetch all archived memberships
    const archivedMemberships = await prisma.familyMembership.findMany({
      where: {
        status: MembershipStatus.ARCHIVED,
      },
      include: {
        person: true,
        familyGroup: true,
      },
      orderBy: [
        { familyGroup: { primaryLastName: 'asc' } },
        { person: { lastName: 'asc' } },
        { person: { firstName: 'asc' } },
      ],
    })

    // Group by family
    const familyGroups = archivedMemberships.reduce(
      (acc, membership) => {
        const familyId = membership.familyGroup.id
        if (!acc[familyId]) {
          acc[familyId] = {
            id: familyId,
            name: membership.familyGroup.name,
            primaryLastName: membership.familyGroup.primaryLastName,
            members: [],
          }
        }

        acc[familyId].members.push({
          id: membership.id,
          personId: membership.person.id,
          type: membership.type,
          status: membership.status,
          invitedEmail: membership.invitedEmail,
          archivedAt: membership.updatedAt,
          person: {
            id: membership.person.id,
            firstName: membership.person.firstName,
            lastName: membership.person.lastName,
            email: membership.person.email,
            phone: membership.person.phone,
            dateOfBirth: membership.person.dateOfBirth,
            isActive: membership.person.isActive,
          },
        })

        return acc
      },
      {} as Record<
        string,
        {
          id: string
          name: string
          primaryLastName: string | null
          members: Array<{
            id: string
            personId: string
            type: string
            status: string
            invitedEmail: string | null
            archivedAt: Date
            person: {
              id: string
              firstName: string
              lastName: string
              email: string | null
              phone: string | null
              dateOfBirth: Date | null
              isActive: boolean
            }
          }>
        }
      >
    )

    const families = Object.values(familyGroups).sort((a, b) => {
      const aName = a.primaryLastName || a.name
      const bName = b.primaryLastName || b.name
      return aName.localeCompare(bName)
    })

    return NextResponse.json({ families })
  } catch (error) {
    console.error('Error fetching archived members:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
