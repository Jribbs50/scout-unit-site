/**
 * GET /api/roster/archived/export
 * Export archived members to CSV
 * Only ADMIN_LEADER can export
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

    // Build CSV
    const csvRows = []
    csvRows.push('Family,Type,First Name,Last Name,Email,Phone,Date of Birth,Archived Date')

    for (const membership of archivedMemberships) {
      const { person, familyGroup, type, updatedAt } = membership

      csvRows.push(
        [
          `"${familyGroup.name}"`,
          type,
          `"${person.firstName}"`,
          `"${person.lastName}"`,
          person.email || '',
          person.phone || '',
          person.dateOfBirth ? new Date(person.dateOfBirth).toLocaleDateString() : '',
          new Date(updatedAt).toLocaleDateString(),
        ].join(',')
      )
    }

    // Log export
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'ARCHIVED_ROSTER_EXPORTED',
        targetType: 'ROSTER',
        targetId: 'archived',
        metadata: {
          count: archivedMemberships.length,
        },
      },
    })

    const csv = csvRows.join('\n')
    const date = new Date().toISOString().split('T')[0]

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="archived-roster-${date}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting archived roster:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
