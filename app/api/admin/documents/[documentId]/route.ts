import { NextRequest, NextResponse } from 'next/server'
import { del } from '@vercel/blob'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader, canViewLeaderOnlyDocuments } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'

function isTroopBlobUrl(url: string): boolean {
  return url.startsWith('https://') && url.includes('.blob.vercel-storage.com/')
}

interface RouteContext {
  params: Promise<{ documentId: string }>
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

    const { documentId } = await context.params

    const document = await prisma.document.findUnique({
      where: { id: documentId },
    })

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    if (
      document.leaderOnly &&
      !canViewLeaderOnlyDocuments(roles)
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    if (isTroopBlobUrl(document.fileUrl)) {
      try {
        await del(document.fileUrl)
      } catch (e) {
        console.warn('Could not delete blob for document:', documentId, e)
      }
    }

    await prisma.document.delete({
      where: { id: documentId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete document error:', error)
    return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 })
  }
}
