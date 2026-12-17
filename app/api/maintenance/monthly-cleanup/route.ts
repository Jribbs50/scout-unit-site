/**
 * GET/POST /api/maintenance/monthly-cleanup
 *
 * The single monthly cron. Runs both retention cleanups:
 *   1. Audit logs      — deletes entries older than 180 days.
 *   2. News hero images — deletes blobs for posts older than 365 days.
 *
 * Auth: see lib/cron-auth.ts — Bearer $CRON_SECRET, or a Vercel-initiated cron.
 */

import { NextRequest } from 'next/server'
import { cronRouteHandler } from '@/lib/cron-route'
import { runAuditLogCleanup } from '@/lib/jobs/audit-log-cleanup'
import { runNewsImageCleanup } from '@/lib/jobs/news-image-cleanup'

const LABEL = 'Monthly Cleanup'

function describe(label: string, result: PromiseSettledResult<unknown>) {
  if (result.status === 'fulfilled') {
    return { ok: true, result: result.value }
  }

  console.error(`[${LABEL}] ${label} failed:`, result.reason)
  return {
    ok: false,
    error: result.reason instanceof Error ? result.reason.message : String(result.reason),
  }
}

async function runMonthlyCleanup() {
  // Independent jobs: a failure in one must not stop the other from running.
  const [audit, images] = await Promise.allSettled([
    runAuditLogCleanup(),
    runNewsImageCleanup(),
  ])

  const auditLogs = describe('Audit log cleanup', audit)
  const newsImages = describe('News image cleanup', images)
  const failed = [auditLogs, newsImages].filter((job) => !job.ok).length

  if (failed > 0) {
    // Surfaces in the Vercel cron log instead of looking like a clean run.
    throw new Error(
      `${failed} of 2 cleanup jobs failed: ${JSON.stringify({ auditLogs, newsImages })}`
    )
  }

  console.log(`[${LABEL}] Both cleanup jobs completed.`)

  return {
    message: 'Monthly cleanup run complete',
    auditLogs: auditLogs.result,
    newsImages: newsImages.result,
  }
}

const handler = cronRouteHandler(LABEL, runMonthlyCleanup, 'Failed to run monthly cleanup')

export async function GET(request: NextRequest) {
  return handler(request)
}

export async function POST(request: NextRequest) {
  return handler(request)
}
