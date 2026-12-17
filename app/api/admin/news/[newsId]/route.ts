import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { del } from '@vercel/blob'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { newsPostSchema } from '@/lib/validations'
import { slugify } from '@/lib/utils'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'

function isBlobUrl(url: string | null | undefined): url is string {
  return !!url && url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

interface RouteContext {
  params: Promise<{ newsId: string }>
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { newsId } = await context.params

    const existing = await prisma.newsPost.findUnique({ where: { id: newsId } })
    if (!existing) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    const body = await request.json()
    const validatedData = newsPostSchema.parse(body)

    // Regenerate slug if title changed
    let slug = existing.slug
    if (validatedData.title !== existing.title) {
      slug = slugify(validatedData.title)
      const conflict = await prisma.newsPost.findUnique({ where: { slug } })
      if (conflict && conflict.id !== newsId) {
        slug = `${slug}-${Date.now()}`
      }
    }

    const post = await prisma.newsPost.update({
      where: { id: newsId },
      data: {
        title: validatedData.title,
        slug,
        category: validatedData.category,
        excerpt: validatedData.excerpt || null,
        body: validatedData.body,
        heroImageUrl: validatedData.heroImageUrl || null,
      },
    })

    // Delete the old blob if the image was replaced
    const oldUrl = existing.heroImageUrl
    const newUrl = validatedData.heroImageUrl || null
    if (isBlobUrl(oldUrl) && oldUrl !== newUrl) {
      await del(oldUrl)
    }

    revalidatePath('/news')
    revalidatePath(`/news/${post.slug}`)
    return NextResponse.json({ success: true, post })
  } catch (error) {
    console.error('Update news error:', error)
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { newsId } = await context.params

    const existing = await prisma.newsPost.findUnique({ where: { id: newsId } })
    if (!existing) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    await prisma.newsPost.delete({ where: { id: newsId } })

    if (isBlobUrl(existing.heroImageUrl)) {
      await del(existing.heroImageUrl)
    }

    revalidatePath('/news')
    revalidatePath(`/news/${existing.slug}`)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete news error:', error)
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 })
  }
}
