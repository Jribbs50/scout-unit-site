/**
 * PUT /api/my-family/member/[id]
 * Allow parents to update their scouts' email and phone
 * Parents can only edit scouts in their family, not other adults
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const updateFamilyMemberSchema = z.object({
  email: z.string().email('Valid email is required').optional(),
  phone: z.string().optional().or(z.null()),
})

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const membershipId = params.id
    const body = await request.json()
    const validation = updateFamilyMemberSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    // Get the current user's person and memberships
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        person: {
          include: {
            familyMemberships: {
              where: { status: 'ACTIVE' },
              select: {
                type: true,
                familyGroupId: true,
              },
            },
          },
        },
      },
    })

    if (!currentUser?.person) {
      return NextResponse.json({ error: 'Person record not found' }, { status: 404 })
    }

    // Get the target membership
    const targetMembership = await prisma.familyMembership.findUnique({
      where: { id: membershipId },
      include: {
        person: true,
        familyGroup: true,
      },
    })

    if (!targetMembership) {
      return NextResponse.json({ error: 'Membership not found' }, { status: 404 })
    }

    // Check if current user is in the same family
    const currentUserFamilyIds = currentUser.person.familyMemberships.map((m) => m.familyGroupId)
    if (!currentUserFamilyIds.includes(targetMembership.familyGroupId)) {
      return NextResponse.json({ error: 'Cannot edit members outside your family' }, { status: 403 })
    }

    // Check permissions: Only ADULT members can edit SCOUT members
    const currentUserMembership = currentUser.person.familyMemberships.find(
      (m) => m.familyGroupId === targetMembership.familyGroupId
    )

    if (!currentUserMembership || currentUserMembership.type !== 'ADULT') {
      return NextResponse.json(
        { error: 'Only parents can edit other family members' },
        { status: 403 }
      )
    }

    // Cannot edit other adults
    if (targetMembership.type === 'ADULT') {
      return NextResponse.json(
        { error: 'Parents cannot edit other parents\' information' },
        { status: 403 }
      )
    }

    const { email, phone } = validation.data

    // If email is being changed, check it's not in use
    if (email && email.toLowerCase() !== targetMembership.person.email?.toLowerCase()) {
      const existingUser = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      })

      if (existingUser && existingUser.isActive) {
        return NextResponse.json(
          { error: 'Email already in use by another account' },
          { status: 400 }
        )
      }
    }

    // Update person record
    const updatedPerson = await prisma.$transaction(async (tx) => {
      const updateData: any = {}

      if (email !== undefined) {
        updateData.email = email.toLowerCase()
      }

      if (phone !== undefined) {
        updateData.phone = phone || null
      }

      const person = await tx.person.update({
        where: { id: targetMembership.person.id },
        data: updateData,
      })

      // If email changed and person has a user account, update it
      if (email && email.toLowerCase() !== targetMembership.person.email?.toLowerCase()) {
        const personUser = await tx.user.findFirst({
          where: { personId: targetMembership.person.id },
        })

        if (personUser) {
          await tx.user.update({
            where: { id: personUser.id },
            data: { email: email.toLowerCase() },
          })

          // Update pending membership invitedEmail
          await tx.familyMembership.updateMany({
            where: {
              personId: targetMembership.person.id,
              status: 'PENDING',
            },
            data: { invitedEmail: email.toLowerCase() },
          })
        }
      }

      return person
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'PERSON_UPDATED',
        targetType: 'Person',
        targetId: targetMembership.person.id,
        metadata: {
          parentEdit: true,
          targetName: `${targetMembership.person.firstName} ${targetMembership.person.lastName}`,
          updates: {
            email: email?.toLowerCase(),
            phone: phone || null,
          },
          previousValues: {
            email: targetMembership.person.email,
            phone: targetMembership.person.phone,
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      person: {
        id: updatedPerson.id,
        email: updatedPerson.email,
        phone: updatedPerson.phone,
      },
      message: 'Family member information updated successfully',
    })
  } catch (error) {
    console.error('Error updating family member:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
