/**
 * POST /api/invite/accept
 * Accept an invitation and create user account
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { MembershipStatus, MembershipType, Role } from '@prisma/client'
import { hash } from 'bcryptjs'
import { z } from 'zod'

const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = acceptInviteSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { token, password } = validation.data

    // Find the pending membership with this token
    const membership = await prisma.familyMembership.findFirst({
      where: {
        inviteToken: token,
        status: MembershipStatus.PENDING,
      },
      include: {
        person: true,
        familyGroup: true,
      },
    })

    if (!membership) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 })
    }

    // Check if token is expired
    if (membership.inviteExpiry && membership.inviteExpiry < new Date()) {
      return NextResponse.json({ error: 'Invitation has expired' }, { status: 400 })
    }

    // Validate invited email exists
    if (!membership.invitedEmail) {
      return NextResponse.json(
        { error: 'Invalid invitation - missing email address. Please contact an administrator.' },
        { status: 400 }
      )
    }

    // Check if email is already taken
    const email = membership.invitedEmail.toLowerCase()
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await hash(password, 12)

    // Determine role based on membership type
    const userRole = membership.type === MembershipType.SCOUT ? Role.SCOUT : Role.PARENT
    const oldRoleValue = membership.type === MembershipType.SCOUT ? 'scout' : 'parent'

    // Create user and activate membership in a transaction
    const user = await prisma.$transaction(async (tx) => {
      // Create user
      const newUser = await tx.user.create({
        data: {
          email: email,
          passwordHash: hashedPassword,
          displayName: `${membership.person.firstName} ${membership.person.lastName}`,
          role: oldRoleValue, // Set old role field for backwards compatibility
          isActive: true,
          personId: membership.person.id,
        },
      })

      // Add role based on membership type
      await tx.userRole_New.create({
        data: {
          userId: newUser.id,
          role: userRole,
        },
      })

      // Activate membership
      await tx.familyMembership.update({
        where: { id: membership.id },
        data: {
          status: MembershipStatus.ACTIVE,
          activatedAt: new Date(),
          acceptedBy: newUser.id,
          inviteToken: null, // Clear token
        },
      })

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: newUser.id,
          action: 'INVITATION_ACCEPTED',
          targetType: 'FamilyMembership',
          targetId: membership.id,
          metadata: {
            email: membership.invitedEmail,
            personName: `${membership.person.firstName} ${membership.person.lastName}`,
            familyName: membership.familyGroup.name,
          },
        },
      })

      return newUser
    })

    return NextResponse.json({
      success: true,
      message: 'Account created successfully! You can now sign in.',
    })
  } catch (error) {
    console.error('Error accepting invitation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
