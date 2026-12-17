/**
 * POST /api/roles/grant
 * Grant a role to a user
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, Role } from '@prisma/client'
import { z } from 'zod'

const grantRoleSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
  role: z.enum(['PARENT', 'SCOUT', 'LEADER', 'SCOUT_LEADER', 'ADMIN_LEADER']),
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
    const validation = grantRoleSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { userId, role } = validation.data

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get user's current roles
    const userRoles = await getUserRoles(userId)

    // Validation: Scouts cannot be LEADER or ADMIN_LEADER
    if (userRoles.includes(Role.SCOUT) && (role === 'LEADER' || role === 'ADMIN_LEADER')) {
      return NextResponse.json(
        { error: 'Scouts cannot be granted Leader or Admin Leader roles' },
        { status: 400 }
      )
    }

    // Validation: Parents cannot be SCOUT_LEADER
    if (userRoles.includes(Role.PARENT) && role === 'SCOUT_LEADER') {
      return NextResponse.json(
        { error: 'Parents cannot be granted Scout Leader role' },
        { status: 400 }
      )
    }

    // Check if user already has this role
    const existingRole = await prisma.userRole_New.findUnique({
      where: {
        userId_role: {
          userId,
          role: role as Role,
        },
      },
    })

    if (existingRole) {
      return NextResponse.json({ error: 'User already has this role' }, { status: 400 })
    }

    // Grant role
    const userRole = await prisma.userRole_New.create({
      data: {
        userId,
        role: role as Role,
        grantedBy: session.user.id,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.ROLE_GRANTED,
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
      userRole,
      message: `Role ${role} granted successfully`,
    })
  } catch (error) {
    console.error('Error granting role:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
