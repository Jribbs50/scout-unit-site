/**
 * POST /api/admin/eagle-scouts
 * Create a new Eagle Scout entry
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const createEagleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  year: z.number().int().min(1900).max(2100, 'Invalid year'),
  photoUrl: z.string().url().optional().or(z.literal('')).or(z.null()),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = createEagleSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { name, year, photoUrl } = validation.data

    // Create the eagle scout
    const eagle = await prisma.eagleScout.create({
      data: {
        name,
        year,
        photoUrl: photoUrl || null,
      },
    })

    return NextResponse.json({
      success: true,
      eagle,
    })
  } catch (error) {
    console.error('Error creating eagle scout:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
