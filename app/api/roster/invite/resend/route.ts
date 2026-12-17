/**
 * POST /api/roster/invite/resend
 * Resend an invitation (generate new token)
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, MembershipStatus } from '@prisma/client'
import { z } from 'zod'
import crypto from 'crypto'
import { getBaseUrl } from '@/lib/url-utils'
import { sendInviteEmail } from '@/lib/email'

const resendInviteSchema = z.object({
  membershipId: z.string().uuid('Invalid membership ID'),
})

// Generate a secure random token
function generateInviteToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)

    // Only admins can resend invitations
    if (!rosterAuth.canInviteAdults(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = resendInviteSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { membershipId } = validation.data

    // Get the pending membership
    const membership = await prisma.familyMembership.findUnique({
      where: { id: membershipId },
      include: {
        person: true,
        familyGroup: true,
      },
    })

    if (!membership) {
      return NextResponse.json({ error: 'Membership not found' }, { status: 404 })
    }

    if (membership.status !== MembershipStatus.PENDING) {
      return NextResponse.json(
        { error: 'Can only resend invitations for pending memberships' },
        { status: 400 }
      )
    }

    // Use current email from Person record (in case it was updated)
    const currentEmail = membership.person.email || membership.invitedEmail
    const previousInvitedEmail = membership.invitedEmail

    // Validate email exists
    if (!currentEmail) {
      return NextResponse.json(
        { error: 'Cannot resend invitation - no email address found. Please update the person\'s email first.' },
        { status: 400 }
      )
    }

    // Generate new invite token
    const inviteToken = generateInviteToken()
    const inviteExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    // Update membership with new token AND updated email
    await prisma.familyMembership.update({
      where: { id: membershipId },
      data: {
        inviteToken,
        inviteExpiry,
        invitedEmail: currentEmail.toLowerCase(), // Update to current email
        invitedBy: session.user.id,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.INVITATION_RESENT,
        targetType: 'FamilyMembership',
        targetId: membership.id,
        metadata: {
          email: currentEmail, // Log current email, not old one
          oldEmail: previousInvitedEmail,
          personId: membership.person.id,
          personName: `${membership.person.firstName} ${membership.person.lastName}`,
          familyGroupId: membership.familyGroup.id,
          familyName: membership.familyGroup.name,
        },
      },
    })

    // Get base URL from environment or request
    const baseUrl = getBaseUrl(request)
    const inviteUrl = `${baseUrl}/accept-invite?token=${inviteToken}`

    // Send email with new invitation link
    const emailResult = await sendInviteEmail({
      to: currentEmail,
      recipientName: membership.person.firstName,
      familyName: membership.familyGroup.name,
      inviteUrl,
      memberType: membership.type,
    })

    if (!emailResult.success) {
      console.error('Failed to resend invite email:', emailResult.error)
    }

    return NextResponse.json(
      {
        inviteUrl,
        email: currentEmail, // Return the email it was sent to
        emailSent: emailResult.success,
        message: emailResult.success
          ? 'Invitation resent successfully'
          : 'Invitation updated, but email failed to send. Please try again.',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error resending invitation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
