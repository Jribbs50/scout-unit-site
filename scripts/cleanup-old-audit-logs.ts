/**
 * Cleanup old audit logs
 * Deletes audit logs older than 6 months (180 days)
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const RETENTION_DAYS = 180 // 6 months

async function cleanupOldAuditLogs() {
  console.log(`Starting audit log cleanup (retention: ${RETENTION_DAYS} days)...\n`)

  // Calculate cutoff date
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - RETENTION_DAYS)

  console.log(`Deleting audit logs created before: ${cutoffDate.toISOString()}\n`)

  try {
    // Count logs to be deleted
    const count = await prisma.auditLog.count({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
      },
    })

    if (count === 0) {
      console.log('No audit logs to delete.')
      return
    }

    console.log(`Found ${count} audit logs to delete...`)

    // Delete old logs
    const result = await prisma.auditLog.deleteMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
      },
    })

    console.log(`\n✓ Successfully deleted ${result.count} audit logs`)

    // Show remaining count
    const remaining = await prisma.auditLog.count()
    console.log(`\nRemaining audit logs: ${remaining}`)
  } catch (error) {
    console.error('Error during cleanup:', error)
    throw error
  }
}

cleanupOldAuditLogs()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
