/**
 * POST /api/roster/scout
 * Create a new scout with invite token for account setup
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

const createScoutSchema = z.object({
  email: z.string().email('Valid email is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  familyGroupId: z.string().uuid('Family group is required'),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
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

    // Only admins can create scouts
    if (!rosterAuth.canEditRoster(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const validation = createScoutSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { email, firstName, lastName, familyGroupId, phone, dateOfBirth } = validation.data

    // Check if email is already in use
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already in use', message: 'A user with this email already exists' },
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


    // Create scout Person record
    const scout = await prisma.person.create({
      data: {
        firstName,
        lastName,
        email,
        phone: phone || null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        isActive: true,
      },
    })

    // Generate invite token for scout onboarding
    const inviteToken = generateInviteToken()
    const inviteExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    // Create family membership with invitation
    const membership = await prisma.familyMembership.create({
      data: {
        familyGroupId,
        personId: scout.id,
        type: MembershipType.SCOUT,
        status: MembershipStatus.PENDING,
        invitedEmail: email.toLowerCase(),
        inviteToken,
        inviteExpiry,
        invitedBy: session.user.id,
      },
    })

    // Build invite URL
    const baseUrl = getBaseUrl(request)
    const inviteUrl = `${baseUrl}/accept-invite?token=${inviteToken}`

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: AuditAction.INVITATION_SENT,
        targetType: 'FamilyMembership',
        targetId: membership.id,
        metadata: {
          email,
          personId: scout.id,
          personName: `${scout.firstName} ${scout.lastName}`,
          familyGroupId,
          familyName: family.name,
        },
      },
    })

    // Send email with invitation link
    const emailResult = await sendInviteEmail({
      to: email,
      recipientName: firstName,
      familyName: family.name,
      inviteUrl,
      memberType: 'SCOUT',
    })

    if (!emailResult.success) {
      console.error('Failed to send invite email, but invitation was created:', emailResult.error)
    }

    return NextResponse.json(
      {
        person: scout,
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
    console.error('Error creating scout:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
