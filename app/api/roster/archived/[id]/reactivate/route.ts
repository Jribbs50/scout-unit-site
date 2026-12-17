/**
 * POST /api/roster/archived/[id]/reactivate
 * Reactivate an archived member and send new invite
 * Only ADMIN_LEADER can reactivate members
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isAdminLeader } from '@/lib/rbac-v2'
import { MembershipStatus } from '@prisma/client'
import crypto from 'crypto'
import { z } from 'zod'
import { getBaseUrl } from '@/lib/url-utils'
import { sendInviteEmail } from '@/lib/email'

const reactivateSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
})

function generateInviteToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isAdminLeader(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const membershipId = params.id
    const body = await request.json()
    const validation = reactivateSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { firstName, lastName, email, phone, dateOfBirth } = validation.data

    // Get the archived membership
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

    if (membership.status !== MembershipStatus.ARCHIVED) {
      return NextResponse.json({ error: 'Member is not archived' }, { status: 400 })
    }

    // Check if email is already in use by a different active user
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    // If email exists and is active, reject it
    if (existingUser && existingUser.isActive) {
      return NextResponse.json({ error: 'Email already in use by an active account' }, { status: 400 })
    }

    // If email exists, is inactive, but belongs to a DIFFERENT person, reject it
    if (existingUser && !existingUser.isActive && existingUser.personId && existingUser.personId !== membership.person.id) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 400 })
    }

    // Generate new invite token
    const inviteToken = generateInviteToken()
    const inviteExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    // Build invite URL
    const baseUrl = getBaseUrl(request)
    const inviteUrl = `${baseUrl}/accept-invite?token=${inviteToken}`

    // Update person and reactivate membership
    await prisma.$transaction(async (tx) => {
      // Update person details
      await tx.person.update({
        where: { id: membership.person.id },
        data: {
          firstName,
          lastName,
          email,
          phone: phone || null,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
          isActive: true,
        },
      })

      // If there's an existing inactive user for this person, clean it up
      // (they'll create a new account when accepting the invite)
      // This handles both: personId matching OR personId being null (from previous archiving)
      if (existingUser && !existingUser.isActive && (existingUser.personId === membership.person.id || existingUser.personId === null)) {
        // First, delete any user roles
        await tx.userRole_New.deleteMany({
          where: { userId: existingUser.id },
        })

        // Delete any NextAuth sessions
        await tx.session.deleteMany({
          where: { userId: existingUser.id },
        })

        // Delete any NextAuth accounts
        await tx.account.deleteMany({
          where: { userId: existingUser.id },
        })

        // Now we can delete the user (audit logs will remain since we use soft delete)
        // Actually, we can't delete due to audit log foreign key, so just update email and clear personId
        await tx.user.update({
          where: { id: existingUser.id },
          data: {
            email: `archived_${existingUser.id}@temp.local`,
            personId: null, // Clear personId to allow new user creation for this person
            isActive: false,
          },
        })
      }

      // Reactivate membership with new invite
      await tx.familyMembership.update({
        where: { id: membershipId },
        data: {
          status: MembershipStatus.PENDING,
          invitedEmail: email.toLowerCase(),
          inviteToken,
          inviteExpiry,
          invitedBy: session.user.id,
          activatedAt: null,
          acceptedBy: null,
        },
      })

      // Log the reactivation
      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'PERSON_REACTIVATED',
          targetType: 'MEMBERSHIP',
          targetId: membershipId,
          metadata: {
            personName: `${firstName} ${lastName}`,
            familyName: membership.familyGroup.name,
            email,
            inviteUrl,
          },
        },
      })
    })

    // Send reactivation email
    const emailResult = await sendInviteEmail({
      to: email,
      recipientName: firstName,
      familyName: membership.familyGroup.name,
      inviteUrl,
      memberType: membership.type,
    })

    if (!emailResult.success) {
      console.error('Failed to send reactivation email:', emailResult.error)
    }

    return NextResponse.json({
      success: true,
      message: 'Member reactivated successfully',
      inviteUrl,
      emailSent: emailResult.success,
    })
  } catch (error) {
    console.error('Error reactivating member:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
