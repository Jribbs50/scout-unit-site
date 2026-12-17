/**
 * PATCH  /api/my-family/emergency-contacts/[contactId] — edit a saved contact
 * DELETE /api/my-family/emergency-contacts/[contactId] — remove one
 *
 * Adult-only, and only for contacts belonging to the caller's own family.
 * Deleting here does not touch contacts already confirmed on past events —
 * those are stored as snapshots on the event.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles } from '@/lib/rbac'
import { emergencyContactSchema } from '@/lib/validations'
import {
  canManageEmergencyContacts,
  getFamilyGroupIdsForUser,
} from '@/lib/emergency-contacts'

interface RouteContext {
  params: Promise<{ contactId: string }>
}

/** Resolves the contact only when it belongs to one of the caller's families. */
async function findOwnedContact(userId: string, contactId: string) {
  const familyGroupIds = await getFamilyGroupIdsForUser(userId)
  if (familyGroupIds.length === 0) return null

  return prisma.emergencyContact.findFirst({
    where: { id: contactId, familyGroupId: { in: familyGroupIds } },
  })
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!canManageEmergencyContacts(roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { contactId } = await context.params
    const parsed = emergencyContactSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid contact' },
        { status: 400 }
      )
    }

    const existing = await findOwnedContact(session.user.id, contactId)
    if (!existing) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 })
    }

    const contact = await prisma.emergencyContact.update({
      where: { id: contactId },
      data: parsed.data,
    })

    return NextResponse.json({ contact })
  } catch (error) {
    console.error('Error updating emergency contact:', error)
    return NextResponse.json({ error: 'Failed to update emergency contact' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!canManageEmergencyContacts(roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { contactId } = await context.params
    const existing = await findOwnedContact(session.user.id, contactId)
    if (!existing) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 })
    }

    await prisma.emergencyContact.delete({ where: { id: contactId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting emergency contact:', error)
    return NextResponse.json({ error: 'Failed to delete emergency contact' }, { status: 500 })
  }
}
