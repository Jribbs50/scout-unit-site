/**
 * GET /api/invite/verify?token=xxx
 * Verify an invitation token and return invitation details
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { MembershipStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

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
      return NextResponse.json({ error: 'Invalid invitation' }, { status: 404 })
    }

    // Check if token is expired
    if (membership.inviteExpiry && membership.inviteExpiry < new Date()) {
      return NextResponse.json({ error: 'Invitation has expired' }, { status: 400 })
    }

    return NextResponse.json({
      valid: true,
      firstName: membership.person.firstName,
      lastName: membership.person.lastName,
      email: membership.invitedEmail,
      familyName: membership.familyGroup.name,
    })
  } catch (error) {
    console.error('Error verifying invitation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
