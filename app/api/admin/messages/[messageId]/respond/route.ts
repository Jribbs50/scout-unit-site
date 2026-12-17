/**
 * POST /api/admin/messages/[messageId]/respond
 * Send email response to contact message and mark as responded
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import { sendNotificationEmail } from '@/lib/email'
import { getSiteSetupState } from '@/lib/site-settings'

const respondSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  message: z.string().min(1, 'Message is required'),
})

export async function POST(
  request: NextRequest,
  { params }: { params: { messageId: string } }
) {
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
    const validation = respondSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { subject, message } = validation.data
    const messageId = params.messageId

    // Get the contact message
    const contactMessage = await prisma.contactMessage.findUnique({
      where: { id: messageId },
    })

    if (!contactMessage) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    // Send email response
    const emailResult = await sendNotificationEmail({
      to: contactMessage.email,
      subject,
      heading: subject,
      message: `
        <p style="white-space: pre-wrap;">${message}</p>
        <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
        <p style="font-size: 14px; color: #6b7280;">
          This is a response to your inquiry submitted to ${(await getSiteSetupState()).settings.displayName}.
        </p>
      `,
    })

    if (!emailResult.success) {
      console.error('Failed to send response email:', emailResult.error)
      return NextResponse.json(
        { error: 'Failed to send email response' },
        { status: 500 }
      )
    }

    // Mark message as responded
    await prisma.contactMessage.update({
      where: { id: messageId },
      data: {
        responded: true,
        respondedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Response sent successfully',
    })
  } catch (error) {
    console.error('Error sending response:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
