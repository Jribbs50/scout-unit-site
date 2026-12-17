/**
 * GET/POST /api/maintenance/daily-reminders
 *
 * The single daily cron. Runs both outbound reminder jobs:
 *   1. Event reminders  — one per event, `reminderOffsetHours` before it starts.
 *   2. RSVP approval reminders — weekly nudge per pending scout RSVP.
 *
 * Each job decides for itself whether it has anything to send today, so running
 * them daily is correct even though the approval nudge is weekly per RSVP.
 *
 * Auth: see lib/cron-auth.ts — Bearer $CRON_SECRET, or a Vercel-initiated cron.
 */

import { NextRequest } from 'next/server'
import { cronRouteHandler } from '@/lib/cron-route'
import { runEventReminders } from '@/lib/jobs/event-reminders'
import { runRsvpApprovalReminders } from '@/lib/jobs/rsvp-approval-reminders'

const LABEL = 'Daily Reminders'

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

async function runDailyReminders() {
  // Independent jobs: a failure in one must not stop the other from sending.
  const [events, approvals] = await Promise.allSettled([
    runEventReminders(),
    runRsvpApprovalReminders(),
  ])

  const eventReminders = describe('Event reminders', events)
  const rsvpApprovalReminders = describe('RSVP approval reminders', approvals)
  const failed = [eventReminders, rsvpApprovalReminders].filter((job) => !job.ok).length

  if (failed > 0) {
    // Surfaces in the Vercel cron log instead of looking like a clean run.
    throw new Error(
      `${failed} of 2 reminder jobs failed: ${JSON.stringify({
        eventReminders,
        rsvpApprovalReminders,
      })}`
    )
  }

  console.log(`[${LABEL}] Both reminder jobs completed.`)

  return {
    message: 'Daily reminders run complete',
    eventReminders: eventReminders.result,
    rsvpApprovalReminders: rsvpApprovalReminders.result,
  }
}

const handler = cronRouteHandler(LABEL, runDailyReminders, 'Failed to run daily reminders')

export async function GET(request: NextRequest) {
  return handler(request)
}

export async function POST(request: NextRequest) {
  return handler(request)
}
