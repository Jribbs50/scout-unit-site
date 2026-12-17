import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const heroImageSchema = z.object({
  imageUrl: z.string().trim().refine((value) => value.startsWith('/') || /^https?:\/\//.test(value), {
    message: 'Please enter a valid image URL or site path',
  }),
  altText: z.string().optional(),
  sortOrder: z.number().optional(),
  active: z.boolean().optional(),
})

export async function GET() {
  try {
    const session = await getSession()

    if (!session?.user?.id) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }


    const roles = await getUserRoles(session.user.id)

    if (!isLeader(roles)) {

      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    }

    const images = await prisma.heroImage.findMany({
      orderBy: { sortOrder: 'asc' },
    })
    return NextResponse.json(images)
  } catch (error) {
    console.error('Get hero images error:', error)
    return NextResponse.json({ error: 'Failed to fetch hero images' }, { status: 500 })
  }
}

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
    const result = heroImageSchema.safeParse(body)

    if (!result.success) {
      const errors = result.error.errors.map((e) => {
        if (e.path.includes('imageUrl')) {
          if (e.code === 'invalid_string' || e.code === 'invalid_type') {
            return 'Please enter a valid image URL'
          }
          return 'Image URL is required'
        }
        return e.message
      })
      return NextResponse.json({ error: errors[0] }, { status: 400 })
    }

    // Get max sort order
    const maxOrder = await prisma.heroImage.aggregate({
      _max: { sortOrder: true },
    })

    const image = await prisma.heroImage.create({
      data: {
        imageUrl: result.data.imageUrl,
        altText: result.data.altText || null,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        active: result.data.active ?? true,
      },
    })

    return NextResponse.json({ success: true, image })
  } catch (error) {
    console.error('Create hero image error:', error)
    return NextResponse.json({ error: 'Failed to create hero image' }, { status: 500 })
  }
}
