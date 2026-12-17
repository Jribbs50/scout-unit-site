/**
 * GET  /api/my-family/emergency-contacts — the family's saved contacts
 * POST /api/my-family/emergency-contacts — add one
 *
 * Adult-only: scouts never see or edit emergency contacts.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles } from '@/lib/rbac'
import { emergencyContactSchema } from '@/lib/validations'
import {
  canManageEmergencyContacts,
  getFamilyGroupIdsForUser,
  getSavedContactsForUser,
} from '@/lib/emergency-contacts'

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!canManageEmergencyContacts(roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ contacts: await getSavedContactsForUser(session.user.id) })
  } catch (error) {
    console.error('Error fetching emergency contacts:', error)
    return NextResponse.json({ error: 'Failed to load emergency contacts' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!canManageEmergencyContacts(roles)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const parsed = emergencyContactSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid contact' },
        { status: 400 }
      )
    }

    const familyGroupIds = await getFamilyGroupIdsForUser(session.user.id)
    if (familyGroupIds.length === 0) {
      return NextResponse.json(
        { error: 'You are not in an active family group yet. Ask a leader to add you.' },
        { status: 400 }
      )
    }

    const existing = await prisma.emergencyContact.count({
      where: { familyGroupId: familyGroupIds[0] },
    })

    const contact = await prisma.emergencyContact.create({
      data: {
        familyGroupId: familyGroupIds[0],
        ...parsed.data,
        sortOrder: existing,
      },
    })

    return NextResponse.json({ contact }, { status: 201 })
  } catch (error) {
    console.error('Error creating emergency contact:', error)
    return NextResponse.json({ error: 'Failed to save emergency contact' }, { status: 500 })
  }
}
