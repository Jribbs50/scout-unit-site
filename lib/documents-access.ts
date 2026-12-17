import type { Prisma } from '@prisma/client'
import type { Role } from '@prisma/client'
import { canViewLeaderOnlyDocuments } from '@/lib/rbac-v2'

/** Limits leader-only rows for viewers who are not LEADER/ADMIN_LEADER. */
export function documentLeaderVisibilityWhere(roles: Role[]): Prisma.DocumentWhereInput {
  if (canViewLeaderOnlyDocuments(roles)) return {}
  return { leaderOnly: false }
}
