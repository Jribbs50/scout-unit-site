/**
 * POST /api/roster/family
 * Create a new family group
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction } from '@prisma/client'
import { z } from 'zod'

const createFamilySchema = z.object({
  name: z.string().min(1, 'Family name is required'),
  primaryLastName: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can create families
    if (!rosterAuth.canEditRoster(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = createFamilySchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { name, primaryLastName } = validation.data

    // Create family group
    const family = await prisma.familyGroup.create({
      data: {
        name,
        primaryLastName: primaryLastName || null,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.FAMILY_CREATED,
        targetType: 'FamilyGroup',
        targetId: family.id,
        metadata: {
          name: family.name,
          primaryLastName: family.primaryLastName,
        },
      },
    })

    return NextResponse.json(
      {
        family: {
          id: family.id,
          name: family.name,
          primaryLastName: family.primaryLastName,
        },
        message: 'Family group created successfully',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating family:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
