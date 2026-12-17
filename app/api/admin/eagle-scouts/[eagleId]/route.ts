import { NextRequest, NextResponse } from 'next/server'
import { del } from '@vercel/blob'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { z } from 'zod'

function isBlobUrl(url: string | null | undefined): url is string {
  return !!url && url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  year: z.number().int().min(1900).max(2100).optional(),
  photoUrl: z.string().url().nullable().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ eagleId: string }> }
) {
  try {
    const session = await getSession()

    if (!session?.user?.id) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }


    const roles = await getUserRoles(session.user.id)

    if (!isLeader(roles)) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }

    const { eagleId } = await params
    const body = await request.json()
    const result = updateSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    const existing = await prisma.eagleScout.findUnique({ where: { id: eagleId } })

    const eagle = await prisma.eagleScout.update({
      where: { id: eagleId },
      data: result.data,
    })

    // Delete old blob if photo was replaced or removed
    const newPhotoUrl = result.data.photoUrl !== undefined ? result.data.photoUrl : existing?.photoUrl
    if (isBlobUrl(existing?.photoUrl) && existing?.photoUrl !== newPhotoUrl) {
      await del(existing.photoUrl)
    }

    return NextResponse.json({ success: true, eagle })
  } catch (error) {
    console.error('Update eagle scout error:', error)
    return NextResponse.json({ error: 'Failed to update eagle scout' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ eagleId: string }> }
) {
  try {
    const session = await getSession()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eagleId } = await params

    const existing = await prisma.eagleScout.findUnique({ where: { id: eagleId } })

    await prisma.eagleScout.delete({ where: { id: eagleId } })

    if (isBlobUrl(existing?.photoUrl)) {
      await del(existing.photoUrl)
    }

    return NextResponse.json({ success: true, message: 'Eagle Scout deleted' })
  } catch (error) {
    console.error('Delete eagle scout error:', error)
    return NextResponse.json({ error: 'Failed to delete eagle scout' }, { status: 500 })
  }
}
