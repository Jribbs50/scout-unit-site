import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'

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

    const count = await prisma.contactMessage.count({
      where: { responded: false },
    })

    return NextResponse.json({ count })
  } catch (error) {
    console.error('Get message count error:', error)
    return NextResponse.json({ error: 'Failed to get message count' }, { status: 500 })
  }
}
