import { UserRole, Role } from '@prisma/client'
import { getSession } from './auth'
import { prisma } from './db'
import { redirect } from 'next/navigation'

// Define permissions for each role
export const rolePermissions = {
  visitor: ['read_public'],
  parent: ['read_public', 'read_member', 'rsvp', 'permission_ack', 'mark_paid', 'download_docs'],
  scout: ['read_public', 'read_member', 'logbook_own', 'download_resources'],
  leader: ['all_admin', 'read_public', 'read_member', 'rsvp', 'permission_ack', 'mark_paid', 'download_docs', 'logbook_own', 'download_resources'],
} as const

export type Permission =
  | 'read_public'
  | 'read_member'
  | 'rsvp'
  | 'permission_ack'
  | 'mark_paid'
  | 'download_docs'
  | 'logbook_own'
  | 'download_resources'
  | 'all_admin'

// Check if a role has a specific permission
export function hasPermission(role: UserRole | null, permission: Permission): boolean {
  if (!role) return permission === 'read_public'
  const permissions = rolePermissions[role]
  return (permissions as readonly string[]).includes('all_admin') || (permissions as readonly string[]).includes(permission)
}

// Check if user can access a route based on allowed roles
export function canAccessRoute(userRole: UserRole | null, allowedRoles: UserRole[]): boolean {
  if (!userRole) return false
  if (userRole === 'leader') return true // Leaders can access everything
  return allowedRoles.includes(userRole)
}

// Server-side route protection
export async function requireAuth(allowedRoles?: UserRole[]) {
  const session = await getSession()

  if (!session?.user) {
    redirect('/login')
  }

  if (allowedRoles && !canAccessRoute(session.user.role, allowedRoles)) {
    redirect('/app?error=unauthorized')
  }

  return session.user
}

// Check if user is a leader
export async function requireLeader() {
  return requireAuth(['leader'])
}

// Check if user is authenticated (any role)
export async function requireMember() {
  return requireAuth(['parent', 'scout', 'leader'])
}

// Check if user is a parent
export async function requireParent() {
  return requireAuth(['parent', 'leader'])
}

// ============================================
// RBAC v2 - New Multi-Role System
// ============================================

/**
 * Get all roles for a user
 */
export async function getUserRoles(userId: string): Promise<Role[]> {
  try {
    const userRoles = await prisma.userRole_New.findMany({
      where: { userId },
      select: { role: true },
    })
    return userRoles.map((ur) => ur.role)
  } catch (error) {
    console.error('Error fetching user roles:', error)
    return []
  }
}

/**
 * Check if user has a specific role
 */
export function hasRole(roles: Role[], role: Role): boolean {
  return roles.includes(role)
}

/**
 * Check if user is a leader (any leader role)
 */
export function isLeader(roles: Role[]): boolean {
  return (
    roles.includes('LEADER') ||
    roles.includes('ADMIN_LEADER') ||
    roles.includes('SCOUT_LEADER')
  )
}

/**
 * Check if user is an admin leader (full admin access)
 */
export function isAdminLeader(roles: Role[]): boolean {
  return roles.includes('ADMIN_LEADER')
}

/**
 * Server-side route protection using RBAC v2
 */
export async function requireAdminLeader() {
  const session = await getSession()
  if (!session?.user) {
    redirect('/login')
  }

  const roles = await getUserRoles(session.user.id)
  if (!isAdminLeader(roles)) {
    redirect('/app?error=unauthorized')
  }

  return session.user
}
