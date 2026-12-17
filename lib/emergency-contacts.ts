import { prisma } from '@/lib/db'
import type { Role } from '@prisma/client'

/**
 * Emergency contacts are adult-only: scouts never see or edit them, on their
 * own record or anyone else's. A scout who also holds an adult role (a parent
 * or leader account) is judged by that adult role.
 */
export function canManageEmergencyContacts(roles: Role[]): boolean {
  const hasAdultRole = roles.some(
    (role) => role === 'PARENT' || role === 'LEADER' || role === 'SCOUT_LEADER' || role === 'ADMIN_LEADER'
  )
  if (hasAdultRole) return true
  return !roles.includes('SCOUT')
}

/** Active family group ids for a user, via their linked Person record. */
export async function getFamilyGroupIdsForUser(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { personId: true },
  })

  if (!user?.personId) return []

  const memberships = await prisma.familyMembership.findMany({
    where: { personId: user.personId, status: 'ACTIVE' },
    select: { familyGroupId: true },
  })

  return memberships.map((membership) => membership.familyGroupId)
}

/**
 * Whether `attendeeUserId` is someone `userId` may confirm contacts for:
 * themselves, or an active member of one of their family groups.
 */
export async function canConfirmForAttendee(
  userId: string,
  attendeeUserId: string
): Promise<boolean> {
  if (userId === attendeeUserId) return true

  const familyGroupIds = await getFamilyGroupIdsForUser(userId)
  if (familyGroupIds.length === 0) return false

  const attendee = await prisma.user.findUnique({
    where: { id: attendeeUserId },
    select: { personId: true },
  })

  if (!attendee?.personId) return false

  const shared = await prisma.familyMembership.count({
    where: {
      personId: attendee.personId,
      status: 'ACTIVE',
      familyGroupId: { in: familyGroupIds },
    },
  })

  return shared > 0
}

/** A family's saved contacts, in display order. */
export async function getSavedContactsForUser(userId: string) {
  const familyGroupIds = await getFamilyGroupIdsForUser(userId)
  if (familyGroupIds.length === 0) return []

  return prisma.emergencyContact.findMany({
    where: { familyGroupId: { in: familyGroupIds } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })
}
