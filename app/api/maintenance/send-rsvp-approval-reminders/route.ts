/**
 * GET/POST /api/maintenance/send-rsvp-approval-reminders
 *
 * Manual trigger for the weekly RSVP approval reminder job. The scheduled run
 * happens inside /api/maintenance/daily-reminders — this endpoint exists so the
 * job can be run or debugged on its own.
 *
 * Auth: see lib/cron-auth.ts — Bearer $CRON_SECRET, or a Vercel-initiated cron.
 */

import { NextRequest } from 'next/server'
import { cronRouteHandler } from '@/lib/cron-route'
import { runRsvpApprovalReminders } from '@/lib/jobs/rsvp-approval-reminders'

const handler = cronRouteHandler(
  'RSVP Approval Reminders',
  runRsvpApprovalReminders,
  'Failed to send RSVP approval reminders'
)

export async function GET(request: NextRequest) {
  return handler(request)
}

export async function POST(request: NextRequest) {
  return handler(request)
}
