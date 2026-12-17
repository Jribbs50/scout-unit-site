/**
 * POST /api/roster/invite
 * Send invitation to an adult to join a family
 * Admin-only endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getUserRoles, rosterAuth } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { AuditAction, MembershipType, MembershipStatus } from '@prisma/client'
import { z } from 'zod'
import crypto from 'crypto'
import { getBaseUrl } from '@/lib/url-utils'
import { sendInviteEmail } from '@/lib/email'

const inviteSchema = z.object({
  email: z.string().email('Valid email is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  familyGroupId: z.string().uuid('Invalid family group ID'),
  phone: z.string().optional(),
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

    // Only admins can invite adults
    if (!rosterAuth.canInviteAdults(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = inviteSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { email, firstName, lastName, familyGroupId, phone } = validation.data

    // Check if email is already in use by a User
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (existingUser) {
      return NextResponse.json(
        {
          error: 'Email already in use',
          message: 'A user with this email already exists',
        },
        { status: 400 }
      )
    }

    // Check if family exists
    const family = await prisma.familyGroup.findUnique({
      where: { id: familyGroupId },
    })

    if (!family) {
      return NextResponse.json({ error: 'Family group not found' }, { status: 404 })
    }

    // Create Person record
    const person = await prisma.person.create({
      data: {
        firstName,
        lastName,
        email,
        phone: phone || null,
        isActive: true,
      },
    })

    // Generate invite token
    const inviteToken = generateInviteToken()
    const inviteExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    // Create pending family membership with invitation
    const membership = await prisma.familyMembership.create({
      data: {
        familyGroupId,
        personId: person.id,
        type: MembershipType.ADULT,
        status: MembershipStatus.PENDING,
        invitedEmail: email,
        inviteToken,
        inviteExpiry,
        invitedBy: session.user.id,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.INVITATION_SENT,
        targetType: 'FamilyMembership',
        targetId: membership.id,
        metadata: {
          email,
          personId: person.id,
          personName: `${person.firstName} ${person.lastName}`,
          familyGroupId,
          familyName: family.name,
        },
      },
    })

    // Get base URL from environment or request
    const baseUrl = getBaseUrl(request)
    const inviteUrl = `${baseUrl}/accept-invite?token=${inviteToken}`

    // Send email with invitation link
    const emailResult = await sendInviteEmail({
      to: email,
      recipientName: firstName,
      familyName: family.name,
      inviteUrl,
      memberType: 'ADULT',
    })

    if (!emailResult.success) {
      console.error('Failed to send invite email, but invitation was created:', emailResult.error)
    }

    return NextResponse.json(
      {
        person,
        membership,
        inviteUrl,
        emailSent: emailResult.success,
        message: emailResult.success
          ? 'Invitation sent successfully'
          : 'Invitation created, but email failed to send. Please resend the invitation.',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error sending invitation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
