import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'

interface RouteContext {
  params: Promise<{ messageId: string }>
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { messageId } = await context.params

    const existing = await prisma.contactMessage.findUnique({
      where: { id: messageId }
    })
    if (!existing) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    const body = await request.json()
    const { responded } = body

    // Toggle responded status
    const message = await prisma.contactMessage.update({
      where: { id: messageId },
      data: {
        responded: responded,
        respondedAt: responded ? new Date() : null,
      },
    })

    return NextResponse.json({ success: true, message })
  } catch (error) {
    console.error('Update message error:', error)
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 })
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

    const { messageId } = await context.params

    const existing = await prisma.contactMessage.findUnique({
      where: { id: messageId }
    })
    if (!existing) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    await prisma.contactMessage.delete({ where: { id: messageId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete message error:', error)
    return NextResponse.json({ error: 'Failed to delete message' }, { status: 500 })
  }
}
