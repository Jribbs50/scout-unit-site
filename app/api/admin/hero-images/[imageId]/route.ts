import { NextRequest, NextResponse } from 'next/server'
import { del } from '@vercel/blob'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { z } from 'zod'

function isBlobUrl(url: string): boolean {
  return url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

const updateSchema = z.object({
  imageUrl: z.string().url().optional(),
  altText: z.string().optional().nullable(),
  sortOrder: z.number().optional(),
  active: z.boolean().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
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

    const { imageId } = await params
    const body = await request.json()
    const result = updateSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      )
    }

    const existing = await prisma.heroImage.findUnique({ where: { id: imageId } })
    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const image = await prisma.heroImage.update({
      where: { id: imageId },
      data: result.data,
    })

    if (
      result.data.imageUrl !== undefined &&
      isBlobUrl(existing.imageUrl) &&
      existing.imageUrl !== result.data.imageUrl
    ) {
      try {
        await del(existing.imageUrl)
      } catch (e) {
        console.warn('Failed to delete replaced hero image blob:', e)
      }
    }

    return NextResponse.json({ success: true, image })
  } catch (error) {
    console.error('Update hero image error:', error)
    return NextResponse.json({ error: 'Failed to update hero image' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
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

    const { imageId } = await params

    const image = await prisma.heroImage.findUnique({ where: { id: imageId } })
    if (!image) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    await prisma.heroImage.delete({ where: { id: imageId } })

    if (isBlobUrl(image.imageUrl)) {
      await del(image.imageUrl)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete hero image error:', error)
    return NextResponse.json({ error: 'Failed to delete hero image' }, { status: 500 })
  }
}
