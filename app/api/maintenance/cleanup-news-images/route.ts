/**
 * /api/maintenance/cleanup-news-images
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
  runNewsImageCleanup,
  getNewsImageCleanupStatus,
} from '@/lib/jobs/news-image-cleanup'

const LABEL = 'News Image Cleanup'

export async function POST(request: NextRequest) {
  return cronRouteHandler(LABEL, runNewsImageCleanup, 'Failed to cleanup news images')(request)
}

export async function GET(request: NextRequest) {
  return cronRouteHandler(
    LABEL,
    getNewsImageCleanupStatus,
    'Failed to check cleanup status'
  )(request)
}
