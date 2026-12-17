import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader, canViewLeaderOnlyDocuments } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { documentSchema } from '@/lib/validations'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session?.user?.id) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }


    const roles = await getUserRoles(session.user.id)

    if (!isLeader(roles)) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }

    const body = await request.json()
    const validatedData = documentSchema.parse(body)

    const leaderOnly =
      canViewLeaderOnlyDocuments(roles) && validatedData.leaderOnly === true

    const document = await prisma.document.create({
      data: {
        title: validatedData.title,
        category: validatedData.category,
        fileUrl: validatedData.fileUrl,
        version: validatedData.version || null,
        leaderOnly,
        updatedById: session.user.id,
      },
    })

    return NextResponse.json({ success: true, document })
  } catch (error) {
    if (error instanceof ZodError) {
      const first = error.errors[0]
      return NextResponse.json(
        { error: first?.message ?? 'Invalid data' },
        { status: 400 }
      )
    }
    console.error('Create document error:', error)
    return NextResponse.json({ error: 'Failed to create document' }, { status: 500 })
  }
}
