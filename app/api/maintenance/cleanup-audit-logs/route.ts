/**
 * /api/maintenance/cleanup-audit-logs
 *
 *   POST — run the cleanup
 *   GET  — dry run: report what a cleanup would delete
 *
 * Manual endpoint. The scheduled run happens inside
 * /api/maintenance/monthly-cleanup, which does the work on GET because that is
 * the method Vercel Cron uses.
 *
 * Auth: see lib/cron-auth.ts — Bearer $CRON_SECRET, or a Vercel-initiated cron.
 */

import { NextRequest } from 'next/server'
import { cronRouteHandler } from '@/lib/cron-route'
import {
  runAuditLogCleanup,
  getAuditLogCleanupStatus,
} from '@/lib/jobs/audit-log-cleanup'

const LABEL = 'Audit Cleanup'

export async function POST(request: NextRequest) {
  return cronRouteHandler(LABEL, runAuditLogCleanup, 'Failed to cleanup audit logs')(request)
}

export async function GET(request: NextRequest) {
  return cronRouteHandler(
    LABEL,
    getAuditLogCleanupStatus,
    'Failed to check cleanup status'
  )(request)
}
