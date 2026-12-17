/**
 * Deletes audit logs past their retention window.
 *
 * Runs as part of the monthly cleanup cron; also reachable on its own at
 * /api/maintenance/cleanup-audit-logs for manual runs.
 */
import { prisma } from '@/lib/db'

export const AUDIT_LOG_RETENTION_DAYS = 180 // 6 months
const LABEL = 'Audit Cleanup'

function cutoff(): Date {
  const date = new Date()
  date.setDate(date.getDate() - AUDIT_LOG_RETENTION_DAYS)
  return date
}

export async function runAuditLogCleanup() {
  const cutoffDate = cutoff()

  console.log(`[${LABEL}] Deleting logs created before: ${cutoffDate.toISOString()}`)

  const count = await prisma.auditLog.count({
    where: { createdAt: { lt: cutoffDate } },
  })

  if (count === 0) {
    console.log(`[${LABEL}] No logs to delete`)
    return {
      message: 'No audit logs to delete',
      deleted: 0,
      cutoffDate: cutoffDate.toISOString(),
    }
  }

  const result = await prisma.auditLog.deleteMany({
    where: { createdAt: { lt: cutoffDate } },
  })

  console.log(`[${LABEL}] Successfully deleted ${result.count} audit logs`)

  const remaining = await prisma.auditLog.count()

  return {
    message: `Successfully deleted ${result.count} audit logs`,
    deleted: result.count,
    remaining,
    cutoffDate: cutoffDate.toISOString(),
    retentionDays: AUDIT_LOG_RETENTION_DAYS,
  }
}

/** Dry run: what a cleanup would delete right now. */
export async function getAuditLogCleanupStatus() {
  const cutoffDate = cutoff()

  const [logsToDelete, totalLogs] = await Promise.all([
    prisma.auditLog.count({ where: { createdAt: { lt: cutoffDate } } }),
    prisma.auditLog.count(),
  ])

  return {
    message: 'Audit log cleanup status',
    totalLogs,
    logsToDelete,
    cutoffDate: cutoffDate.toISOString(),
    retentionDays: AUDIT_LOG_RETENTION_DAYS,
  }
}
