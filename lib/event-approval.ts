import type { Event } from '@prisma/client'

/**
 * Which events need a parent to sign off on a scout's RSVP.
 *
 * Scouts can RSVP to meetings and other free events on their own. Campouts —
 * and anything else that costs money — commit the family to paying, so a parent
 * has to approve or deny the scout's RSVP before it counts.
 */
export function requiresParentApproval(
  event: Pick<Event, 'category' | 'costAmount'>
): boolean {
  return event.category === 'campout' || (event.costAmount ?? 0) > 0
}

/**
 * The same rule expressed as a Prisma filter, for queries that scan events
 * rather than checking one. Keep this in sync with requiresParentApproval().
 */
export const parentApprovalEventFilter = {
  OR: [{ category: 'campout' as const }, { costAmount: { gt: 0 } }],
}

/**
 * Which events collect emergency contacts for their attendees.
 *
 * Campouts only: an overnight trip is where a leader may need to reach someone
 * at 2am. A paid event that is not a campout does not need them.
 */
export function requiresEmergencyContacts(
  event: Pick<Event, 'category'>
): boolean {
  return event.category === 'campout'
}

/** The same rule as a Prisma filter. Keep in sync with requiresEmergencyContacts(). */
export const emergencyContactEventFilter = { category: 'campout' as const }
