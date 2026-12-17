/**
 * PUT /api/roster/person/[id]
 * Update person details (name, email, phone, DOB)
 * Only ADMIN_LEADER can update persons
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, isAdminLeader } from '@/lib/rbac-v2'
import { z } from 'zod'

const updatePersonSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional().or(z.literal('')).or(z.null()),
  phone: z.string().optional().or(z.null()),
  dateOfBirth: z.string().optional().or(z.null()),
})

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isAdminLeader(roles)) {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const personId = params.id
    const body = await request.json()
    const validation = updatePersonSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    // Get existing person
    const existingPerson = await prisma.person.findUnique({
      where: { id: personId },
    })

    if (!existingPerson) {
      return NextResponse.json({ error: 'Person not found' }, { status: 404 })
    }

    const updateData: any = {}
    if (validation.data.firstName !== undefined) updateData.firstName = validation.data.firstName
    if (validation.data.lastName !== undefined) updateData.lastName = validation.data.lastName
    if (validation.data.email !== undefined)
      updateData.email = validation.data.email || null
    if (validation.data.phone !== undefined)
      updateData.phone = validation.data.phone || null
    if (validation.data.dateOfBirth !== undefined)
      updateData.dateOfBirth = validation.data.dateOfBirth
        ? new Date(validation.data.dateOfBirth)
        : null

    // Update person and cascade email changes to related records
    const person = await prisma.$transaction(async (tx) => {
      // Update person record
      const updatedPerson = await tx.person.update({
        where: { id: personId },
        data: updateData,
      })

      // If email changed, update it everywhere (privacy: don't store old email)
      if (updateData.email !== undefined && updateData.email !== existingPerson.email) {
        const newEmail = updateData.email?.toLowerCase()

        // Update associated User email (if exists)
        await tx.user.updateMany({
          where: { personId: personId },
          data: { email: newEmail },
        })

        // Update pending membership invitedEmail (if exists)
        if (newEmail) {
          await tx.familyMembership.updateMany({
            where: {
              personId: personId,
              status: 'PENDING',
            },
            data: { invitedEmail: newEmail },
          })
        }
      }

      return updatedPerson
    })

    // Log the action (only place we keep old email for compliance)
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'PERSON_UPDATED',
        targetType: 'Person',
        targetId: personId,
        metadata: {
          updates: updateData,
          previousValues: {
            firstName: existingPerson.firstName,
            lastName: existingPerson.lastName,
            email: existingPerson.email, // Old email preserved only in audit log
            phone: existingPerson.phone,
            dateOfBirth: existingPerson.dateOfBirth,
          },
        },
      },
    })

    return NextResponse.json({
      person: {
        id: person.id,
        firstName: person.firstName,
        lastName: person.lastName,
        email: person.email,
        phone: person.phone,
        dateOfBirth: person.dateOfBirth,
        isActive: person.isActive,
      },
      message: 'Person updated successfully',
    })
  } catch (error) {
    console.error('Error updating person:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
