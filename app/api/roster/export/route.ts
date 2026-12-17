/**
 * GET /api/roster/export
 * Export all roster emails as CSV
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

    // Get all active family memberships with person data
    const memberships = await prisma.familyMembership.findMany({
      where: {
        status: MembershipStatus.ACTIVE,
      },
      include: {
        person: true,
        familyGroup: true,
      },
      orderBy: [
        { familyGroup: { name: 'asc' } },
        { type: 'asc' },
        { person: { lastName: 'asc' } },
        { person: { firstName: 'asc' } },
      ],
    })

    // Build CSV data
    const csvRows = []

    // Header row
    csvRows.push('Family,Type,First Name,Last Name,Email,Phone')

    // Data rows
    for (const membership of memberships) {
      const { person, familyGroup, type } = membership

      // Only include if person has an email
      if (person.email) {
        const row = [
          `"${familyGroup.name}"`,
          type,
          `"${person.firstName}"`,
          `"${person.lastName}"`,
          person.email,
          person.phone || '',
        ]
        csvRows.push(row.join(','))
      }
    }

    const csvContent = csvRows.join('\n')

    // Log the export
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'ROSTER_EXPORTED',
        targetType: 'ROSTER',
        targetId: 'all',
        metadata: {
          emailCount: csvRows.length - 1, // subtract header row
        },
      },
    })

    // Return CSV file
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="roster-emails-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting roster:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
