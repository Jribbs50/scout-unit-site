/**
 * POST /api/roster/deactivate
 * Deactivate a user or person
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction } from '@prisma/client'
import { z } from 'zod'

const deactivateSchema = z.object({
  userId: z.string().uuid().optional(),
  personId: z.string().uuid().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can deactivate
    if (!rosterAuth.canEditRoster(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = deactivateSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { userId, personId } = validation.data

    if (!userId && !personId) {
      return NextResponse.json(
        { error: 'Either userId or personId must be provided' },
        { status: 400 }
      )
    }

    // Deactivate User
    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      })

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }

      if (user.id === session.user.id) {
        return NextResponse.json({ error: 'Cannot deactivate yourself' }, { status: 400 })
      }

      await prisma.user.update({
        where: { id: userId },
        data: { isActive: false },
      })

      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: AuditAction.USER_DEACTIVATED,
          targetType: 'User',
          targetId: userId,
          metadata: {
            email: user.email,
            displayName: user.displayName,
          },
        },
      })
    }

    // Deactivate Person
    if (personId) {
      const person = await prisma.person.findUnique({
        where: { id: personId },
      })

      if (!person) {
        return NextResponse.json({ error: 'Person not found' }, { status: 404 })
      }

      await prisma.person.update({
        where: { id: personId },
        data: { isActive: false },
      })

      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          action: AuditAction.PERSON_DEACTIVATED,
          targetType: 'Person',
          targetId: personId,
          metadata: {
            firstName: person.firstName,
            lastName: person.lastName,
            email: person.email,
          },
        },
      })
    }

    return NextResponse.json({
      message: 'Deactivated successfully',
    })
  } catch (error) {
    console.error('Error deactivating:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
