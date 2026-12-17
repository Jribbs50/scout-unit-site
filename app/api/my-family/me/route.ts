/**
 * PUT /api/my-family/me
 * Allow users to update their own email and phone
 * Self-service updates for personal contact information
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const updateMyInfoSchema = z.object({
  email: z.string().email('Valid email is required'),
  phone: z.string().optional().or(z.null()),
  subscribeToNews: z.boolean().optional(),
  subscribeToEvents: z.boolean().optional(),
})

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validation = updateMyInfoSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.errors },
        { status: 400 }
      )
    }

    // Get user's person record
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { person: true },
    })

    if (!user?.personId || !user.person) {
      return NextResponse.json({ error: 'Person record not found' }, { status: 404 })
    }

    const { email, phone, subscribeToNews, subscribeToEvents } = validation.data
    const personId = user.personId

    // Check if new email is already in use by someone else
    if (email.toLowerCase() !== user.email.toLowerCase()) {
      const existingUser = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      })

      if (existingUser && existingUser.id !== session.user.id) {
        return NextResponse.json(
          { error: 'Email already in use by another account' },
          { status: 400 }
        )
      }
    }

    // Update person and cascade email changes
    const updatedPerson = await prisma.$transaction(async (tx) => {
      // Update person record
      const person = await tx.person.update({
        where: { id: personId },
        data: {
          email: email.toLowerCase(),
          phone: phone || null,
        },
      })

      // Update User record with email and/or subscription preferences
      const userUpdateData: any = {}

      if (email.toLowerCase() !== user.email.toLowerCase()) {
        userUpdateData.email = email.toLowerCase()
      }

      if (subscribeToNews !== undefined) {
        userUpdateData.subscribeToNews = subscribeToNews
      }

      if (subscribeToEvents !== undefined) {
        userUpdateData.subscribeToEvents = subscribeToEvents
      }

      // Only update if there are changes
      if (Object.keys(userUpdateData).length > 0) {
        await tx.user.update({
          where: { id: session.user.id },
          data: userUpdateData,
        })
      }

      // If email changed, update pending membership invitedEmail
      if (email.toLowerCase() !== user.email.toLowerCase()) {
        await tx.familyMembership.updateMany({
          where: {
            personId: personId,
            status: 'PENDING',
          },
          data: { invitedEmail: email.toLowerCase() },
        })
      }

      return person
    })

    // Log the action
    const auditMetadata: any = {
      selfService: true,
      updates: {
        email: email.toLowerCase(),
        phone: phone || null,
      },
      previousValues: {
        email: user.person.email,
        phone: user.person.phone,
      },
    }

    if (subscribeToNews !== undefined || subscribeToEvents !== undefined) {
      auditMetadata.subscriptionUpdates = {
        subscribeToNews,
        subscribeToEvents,
      }
      auditMetadata.previousSubscriptions = {
        subscribeToNews: user.subscribeToNews,
        subscribeToEvents: user.subscribeToEvents,
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'PERSON_UPDATED',
        targetType: 'Person',
        targetId: personId,
        metadata: auditMetadata,
      },
    })

    // Fetch updated user for subscription status
    const updatedUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { subscribeToNews: true, subscribeToEvents: true },
    })

    return NextResponse.json({
      success: true,
      person: {
        id: updatedPerson.id,
        email: updatedPerson.email,
        phone: updatedPerson.phone,
      },
      subscriptions: {
        subscribeToNews: updatedUser?.subscribeToNews ?? true,
        subscribeToEvents: updatedUser?.subscribeToEvents ?? true,
      },
      message: 'Your information has been updated successfully',
    })
  } catch (error) {
    console.error('Error updating my info:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
