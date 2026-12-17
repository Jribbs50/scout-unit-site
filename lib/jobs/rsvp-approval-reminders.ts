/**
 * Reminds parents once a week about scout RSVPs they have not approved or
 * denied yet, for events the family has to fund (see lib/event-approval.ts).
 * A parent doing either sets parentConfirmed, which drops the RSVP out of this
 * query, so the nagging stops on its own.
 *
 * Safe to run daily: each RSVP is only re-sent once its own week has elapsed.
 *
 * Runs as part of the daily reminders cron; also reachable on its own at
 * /api/maintenance/send-rsvp-approval-reminders for manual runs.
 */
import { prisma } from '@/lib/db'
import { sendRsvpApprovalReminderBatch } from '@/lib/email'
import { getParentContactsForScout } from '@/lib/family'
import { parentApprovalEventFilter } from '@/lib/event-approval'
import { getCronBaseUrl } from '@/lib/url-utils'

const LABEL = 'RSVP Approval Reminders'
const REMINDER_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000

function formatEventDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export async function runRsvpApprovalReminders() {
  const now = new Date()

  const baseUrl = getCronBaseUrl()

  const pending = await prisma.eventRsvp.findMany({
    where: {
      parentConfirmed: false,
      event: {
        startDatetime: { gt: now },
        ...parentApprovalEventFilter,
      },
    },
    include: {
      event: true,
      user: { select: { id: true, displayName: true, isActive: true } },
    },
  })

  // First reminder lands a week after the scout submitted; later ones a week
  // after the previous reminder.
  const due = pending.filter((rsvp) => {
    if (!rsvp.user.isActive) return false
    const lastContact = rsvp.approvalReminderSentAt ?? rsvp.updatedAt
    return now.getTime() - lastContact.getTime() >= REMINDER_INTERVAL_MS
  })

  console.log(
    `[${LABEL}] now=${now.toISOString()} pending=${pending.length} due=${due.length}`
  )

  if (due.length === 0) {
    return {
      message: 'No RSVP approval reminders due',
      pending: pending.length,
      sent: 0,
    }
  }

  const reminders: Array<{
    parentEmail: string
    parentName: string
    scoutName: string
    eventTitle: string
    eventDate: string
    eventCost?: number | null
    rsvpStatus: 'going' | 'not_going'
    eventUrl: string
  }> = []
  const remindedRsvpIds: string[] = []
  const skipped: string[] = []

  for (const rsvp of due) {
    const parents = await getParentContactsForScout(rsvp.userId)

    if (parents.length === 0) {
      // No adult to ask — leave the timestamp alone so it retries next run.
      skipped.push(rsvp.id)
      console.warn(
        `[${LABEL}] No active parents for scout ${rsvp.userId} (rsvp ${rsvp.id}); skipping.`
      )
      continue
    }

    parents.forEach((parent) => {
      reminders.push({
        parentEmail: parent.email,
        parentName: parent.name,
        scoutName: rsvp.user.displayName,
        eventTitle: rsvp.event.title,
        eventDate: formatEventDate(rsvp.event.startDatetime),
        eventCost: rsvp.event.costAmount,
        rsvpStatus: rsvp.status,
        eventUrl: `${baseUrl}/app/events/${rsvp.eventId}`,
      })
    })

    remindedRsvpIds.push(rsvp.id)
  }

  if (reminders.length === 0) {
    return {
      message: 'No reminders sent — no parent contacts found',
      pending: pending.length,
      dueCount: due.length,
      skipped: skipped.length,
      sent: 0,
    }
  }

  const ok = await sendRsvpApprovalReminderBatch({ reminders })

  if (!ok) {
    console.error(`[${LABEL}] Batch send failed for ${reminders.length} reminder(s).`)
    throw new Error('Failed to send RSVP approval reminders')
  }

  // Only stamp the RSVPs whose reminders actually went out, so a failed run
  // retries instead of silently skipping a week.
  await prisma.eventRsvp.updateMany({
    where: { id: { in: remindedRsvpIds } },
    data: { approvalReminderSentAt: now },
  })

  console.log(
    `[${LABEL}] Sent ${reminders.length} reminder(s) covering ${remindedRsvpIds.length} RSVP(s).`
  )

  return {
    message: 'RSVP approval reminders run complete',
    pending: pending.length,
    dueCount: due.length,
    rsvpsReminded: remindedRsvpIds.length,
    emailsSent: reminders.length,
    skipped: skipped.length || undefined,
  }
}
