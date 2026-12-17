import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { newsPostSchema } from '@/lib/validations'
import { slugify } from '@/lib/utils'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { sendNewsNotificationBatch } from '@/lib/email'
import { getBaseUrl } from '@/lib/url-utils'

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
    const sendEmail: boolean = body.sendEmail !== false
    const validatedData = newsPostSchema.parse(body)

    // Generate unique slug
    let slug = slugify(validatedData.title)
    const existingPost = await prisma.newsPost.findUnique({ where: { slug } })
    if (existingPost) {
      slug = `${slug}-${Date.now()}`
    }

    const post = await prisma.newsPost.create({
      data: {
        title: validatedData.title,
        slug,
        category: validatedData.category,
        excerpt: validatedData.excerpt || null,
        body: validatedData.body,
        heroImageUrl: validatedData.heroImageUrl || null,
        authorUserId: session.user.id,
      },
    })

    revalidatePath('/news')

    // Send email notifications to subscribed users (async, don't block response)
    if (!sendEmail) {
      console.log('News post created. Email notifications skipped by creator.')
      return NextResponse.json({ success: true, post })
    }

    const baseUrl = getBaseUrl(request)
    const newsUrl = `${baseUrl}/news/${post.slug}`

    const subscribedUsers = await prisma.user.findMany({
      where: { isActive: true, subscribeToNews: true },
      select: { email: true },
    })

    console.log(`News post created. Sending notifications to ${subscribedUsers.length} subscribed users.`)

    await sendNewsNotificationBatch({
      userEmails: subscribedUsers.map((u) => u.email),
      newsTitle: post.title,
      newsExcerpt: post.excerpt || post.body.substring(0, 150) + '...',
      newsUrl,
    })

    return NextResponse.json({ success: true, post })
  } catch (error) {
    console.error('Create news error:', error)
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 })
  }
}
