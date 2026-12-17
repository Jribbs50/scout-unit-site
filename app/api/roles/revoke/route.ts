/**
 * POST /api/roles/revoke
 * Revoke a role from a user
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, Role } from '@prisma/client'
import { z } from 'zod'

const revokeRoleSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
  role: z.enum(['PARENT', 'SCOUT', 'LEADER', 'ADMIN_LEADER']),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can manage roles
    if (!rosterAuth.canManageRoles(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = revokeRoleSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { userId, role } = validation.data

    // Prevent user from revoking their own ADMIN_LEADER role
    if (userId === session.user.id && role === 'ADMIN_LEADER') {
      return NextResponse.json(
        { error: 'Cannot revoke your own ADMIN_LEADER role' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if this is the user's last role
    if (user.roles.length === 1 && user.roles[0].role === role) {
      return NextResponse.json(
        { error: 'Cannot revoke user\'s last role. User must have at least one role.' },
        { status: 400 }
      )
    }

    // Check if user has this role
    const userRole = await prisma.userRole_New.findUnique({
      where: {
        userId_role: {
          userId,
          role: role as Role,
        },
      },
    })

    if (!userRole) {
      return NextResponse.json({ error: 'User does not have this role' }, { status: 404 })
    }

    // Revoke role
    await prisma.userRole_New.delete({
      where: {
        id: userRole.id,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.ROLE_REVOKED,
        targetType: 'User',
        targetId: userId,
        metadata: {
          role,
          userEmail: user.email,
          userDisplayName: user.displayName,
        },
      },
    })

    return NextResponse.json({
      message: `Role ${role} revoked successfully`,
    })
  } catch (error) {
    console.error('Error revoking role:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
