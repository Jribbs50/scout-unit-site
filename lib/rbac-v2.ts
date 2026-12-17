/**
 * RBAC V2 - Multi-role authorization system
 * Supports users with multiple roles (PARENT, SCOUT, LEADER, ADMIN_LEADER)
 */

import { Role } from '@prisma/client'
import { getSession } from './auth'
import { redirect } from 'next/navigation'
import { prisma } from './db'

// Define permissions for roster management
export const rosterPermissions = {
  // Read permissions
  READ_OWN_FAMILY: 'read_own_family', // Parents/Scouts can view their own family
  READ_ALL_FAMILIES: 'read_all_families', // Leaders can view all families (read-only)

  // Write permissions (Admin only)
  CREATE_SCOUT: 'create_scout',
  CREATE_FAMILY: 'create_family',
  EDIT_FAMILY: 'edit_family',
  INVITE_ADULT: 'invite_adult',
  MANAGE_MEMBERSHIP: 'manage_membership',
  DEACTIVATE_USER: 'deactivate_user',
  MANAGE_ROLES: 'manage_roles',

  // Event permissions
  RSVP: 'rsvp',
  PERMISSION_ACK: 'permission_ack',
  MARK_PAID: 'mark_paid',

  // Content permissions
  MANAGE_EVENTS: 'manage_events',
  MANAGE_NEWS: 'manage_news',
  MANAGE_DOCUMENTS: 'manage_documents',
} as const

export type RosterPermission = (typeof rosterPermissions)[keyof typeof rosterPermissions]

// Define what each role can do
const rolePermissionMap: Record<Role, RosterPermission[]> = {
  PARENT: [
    rosterPermissions.READ_OWN_FAMILY,
    rosterPermissions.RSVP,
    rosterPermissions.PERMISSION_ACK,
    rosterPermissions.MARK_PAID,
  ],
  SCOUT: [rosterPermissions.READ_OWN_FAMILY],
  LEADER: [
    rosterPermissions.READ_ALL_FAMILIES, // Read-only roster; same content tools as scout leader
    rosterPermissions.RSVP,
    rosterPermissions.PERMISSION_ACK,
    rosterPermissions.MARK_PAID,
    rosterPermissions.MANAGE_EVENTS,
    rosterPermissions.MANAGE_NEWS,
    rosterPermissions.MANAGE_DOCUMENTS,
  ],
  SCOUT_LEADER: [
    // Scout with leader privileges (web scribe)
    rosterPermissions.READ_ALL_FAMILIES, // Same roster view as LEADER
    rosterPermissions.RSVP,
    rosterPermissions.PERMISSION_ACK,
    rosterPermissions.MARK_PAID,
    rosterPermissions.MANAGE_EVENTS, // Can manage events
    rosterPermissions.MANAGE_NEWS, // Can manage news
    rosterPermissions.MANAGE_DOCUMENTS,
  ],
  ADMIN_LEADER: [
    // Full access
    rosterPermissions.READ_OWN_FAMILY,
    rosterPermissions.READ_ALL_FAMILIES,
    rosterPermissions.CREATE_SCOUT,
    rosterPermissions.CREATE_FAMILY,
    rosterPermissions.EDIT_FAMILY,
    rosterPermissions.INVITE_ADULT,
    rosterPermissions.MANAGE_MEMBERSHIP,
    rosterPermissions.DEACTIVATE_USER,
    rosterPermissions.MANAGE_ROLES,
    rosterPermissions.RSVP,
    rosterPermissions.PERMISSION_ACK,
    rosterPermissions.MARK_PAID,
    rosterPermissions.MANAGE_EVENTS,
    rosterPermissions.MANAGE_NEWS,
    rosterPermissions.MANAGE_DOCUMENTS,
  ],
}

/**
 * Check if any of the user's roles has a specific permission
 */
export function hasPermission(userRoles: Role[], permission: RosterPermission): boolean {
  if (!userRoles || userRoles.length === 0) return false

  return userRoles.some((role) => {
    const permissions = rolePermissionMap[role]
    return permissions.includes(permission)
  })
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(userRoles: Role[], requiredRoles: Role[]): boolean {
  if (!userRoles || userRoles.length === 0) return false
  return requiredRoles.some((role) => userRoles.includes(role))
}

/**
 * Check if user has all of the specified roles
 */
export function hasAllRoles(userRoles: Role[], requiredRoles: Role[]): boolean {
  if (!userRoles || userRoles.length === 0) return false
  return requiredRoles.every((role) => userRoles.includes(role))
}

/**
 * Check if user is an admin leader
 */
export function isAdminLeader(userRoles: Role[]): boolean {
  return userRoles.includes(Role.ADMIN_LEADER)
}

/**
 * Check if user is any type of leader (LEADER, SCOUT_LEADER, or ADMIN_LEADER)
 */
export function isLeader(userRoles: Role[]): boolean {
  return hasAnyRole(userRoles, [Role.LEADER, Role.SCOUT_LEADER, Role.ADMIN_LEADER])
}

/**
 * Documents marked leader-only are visible only to registered troop leaders (LEADER) and
 * ADMIN_LEADER — not SCOUT_LEADER, parents, or scouts.
 */
export function canViewLeaderOnlyDocuments(userRoles: Role[]): boolean {
  return hasAnyRole(userRoles, [Role.LEADER, Role.ADMIN_LEADER])
}

/**
 * Check if user is a parent
 */
export function isParent(userRoles: Role[]): boolean {
  return userRoles.includes(Role.PARENT)
}

/**
 * Check if user is a scout
 */
export function isScout(userRoles: Role[]): boolean {
  return userRoles.includes(Role.SCOUT)
}

/**
 * Get user's roles from database
 */
export async function getUserRoles(userId: string): Promise<Role[]> {
  const userRoles = await prisma.userRole_New.findMany({
    where: { userId },
    select: { role: true },
  })
  return userRoles.map((ur) => ur.role)
}

/**
 * Get current user's session with roles
 */
export async function getCurrentUserWithRoles() {
  const session = await getSession()
  if (!session?.user?.id) return null

  const roles = await getUserRoles(session.user.id)
  return {
    ...session.user,
    roles,
  }
}

/**
 * Server-side route protection - require authentication
 */
export async function requireAuth() {
  const session = await getSession()
  if (!session?.user) {
    redirect('/login')
  }

  const roles = await getUserRoles(session.user.id)
  return {
    ...session.user,
    roles,
  }
}

/**
 * Server-side route protection - require specific role(s)
 */
export async function requireRole(requiredRoles: Role[]) {
  const user = await requireAuth()

  if (!hasAnyRole(user.roles, requiredRoles)) {
    redirect('/app?error=unauthorized')
  }

  return user
}

/**
 * Server-side route protection - require specific permission
 */
export async function requirePermission(permission: RosterPermission) {
  const user = await requireAuth()

  if (!hasPermission(user.roles, permission)) {
    redirect('/app?error=unauthorized')
  }

  return user
}

/**
 * Server-side - require admin leader role
 */
export async function requireAdminLeader() {
  return requireRole([Role.ADMIN_LEADER])
}

/**
 * Server-side - require any leader role (LEADER, SCOUT_LEADER, or ADMIN_LEADER)
 */
export async function requireLeader() {
  return requireRole([Role.LEADER, Role.SCOUT_LEADER, Role.ADMIN_LEADER])
}

/**
 * Server-side - require parent role
 */
export async function requireParent() {
  return requireRole([Role.PARENT, Role.ADMIN_LEADER])
}

/**
 * Authorization helpers for roster operations
 */
export const rosterAuth = {
  /**
   * Can user view full roster (all families)?
   */
  canViewFullRoster: (roles: Role[]) => hasPermission(roles, rosterPermissions.READ_ALL_FAMILIES),

  /**
   * Can user edit roster (create/edit scouts, families, memberships)?
   */
  canEditRoster: (roles: Role[]) => isAdminLeader(roles),

  /**
   * Can user manage roles?
   */
  canManageRoles: (roles: Role[]) => hasPermission(roles, rosterPermissions.MANAGE_ROLES),

  /**
   * Can user invite adults?
   */
  canInviteAdults: (roles: Role[]) => hasPermission(roles, rosterPermissions.INVITE_ADULT),

  /**
   * Can user view this family group?
   * - Parents/Scouts can view their own family
   * - Leaders can view all families
   * - Admins can view all families
   */
  canViewFamily: async (userId: string, familyGroupId: string): Promise<boolean> => {
    const roles = await getUserRoles(userId)

    // Leaders and admins can view all families
    if (hasPermission(roles, rosterPermissions.READ_ALL_FAMILIES)) {
      return true
    }

    // Parents/Scouts can view their own family
    if (hasPermission(roles, rosterPermissions.READ_OWN_FAMILY)) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          person: {
            include: {
              familyMemberships: {
                where: {
                  familyGroupId,
                  status: 'ACTIVE',
                },
              },
            },
          },
        },
      })

      return (user?.person?.familyMemberships?.length ?? 0) > 0
    }

    return false
  },
}
