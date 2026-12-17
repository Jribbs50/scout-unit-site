/**
 * GET/POST /api/maintenance/send-event-reminders
 *
 * Manual trigger for the event reminder job. The scheduled run happens inside
 * /api/maintenance/daily-reminders — this endpoint exists so the job can be run
 * or debugged on its own.
 *
 * Auth: see lib/cron-auth.ts — Bearer $CRON_SECRET, or a Vercel-initiated cron.
 */

import { NextRequest } from 'next/server'
import { cronRouteHandler } from '@/lib/cron-route'
import { runEventReminders } from '@/lib/jobs/event-reminders'

const handler = cronRouteHandler(
  'Event Reminders',
  runEventReminders,
  'Failed to send event reminders'
)

export async function GET(request: NextRequest) {
  return handler(request)
}

export async function POST(request: NextRequest) {
  return handler(request)
}
