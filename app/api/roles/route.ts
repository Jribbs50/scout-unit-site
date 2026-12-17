/**
 * GET /api/roles
 * Get all users with their roles
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can view role management
    if (!rosterAuth.canManageRoles(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const users = await prisma.user.findMany({
      where: {
        isActive: true,
      },
      include: {
        roles: {
          select: {
            id: true,
            role: true,
            grantedAt: true,
            grantedBy: true,
          },
        },
        person: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: {
        displayName: 'asc',
      },
    })

    const userData = users.map((user) => ({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isActive: user.isActive,
      person: user.person,
      roles: user.roles.map((r) => ({
        id: r.id,
        role: r.role,
        grantedAt: r.grantedAt,
        grantedBy: r.grantedBy,
      })),
    }))

    return NextResponse.json({ users: userData })
  } catch (error) {
    console.error('Error fetching users with roles:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
