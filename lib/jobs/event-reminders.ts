/**
 * Sends reminder emails for upcoming events (see Event.sendReminderEmail /
 * reminderOffsetHours).
 *
 * Runs as part of the daily reminders cron; also reachable on its own at
 * /api/maintenance/send-event-reminders for manual runs.
 */
import { prisma } from '@/lib/db'
import { sendEventReminderBatch } from '@/lib/email'
import { getCronBaseUrl } from '@/lib/url-utils'

const LABEL = 'Event Reminders'

function formatEventDate(iso: Date): string {
  return iso.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export async function runEventReminders() {
  const now = new Date()
  const baseUrl = getCronBaseUrl()

  const candidates = await prisma.event.findMany({
    where: {
      sendReminderEmail: true,
      reminderSentAt: null,
      startDatetime: { gt: now },
    },
  })

  const due = candidates.filter((ev) => {
    const reminderAt = new Date(
      ev.startDatetime.getTime() - ev.reminderOffsetHours * 60 * 60 * 1000
    )
    return reminderAt.getTime() <= now.getTime()
  })

  console.log(
    `[${LABEL}] now=${now.toISOString()} candidates=${candidates.length} due=${due.length}`
  )

  if (due.length === 0) {
    return {
      message: 'No event reminders due',
      processed: 0,
      candidates: candidates.length,
    }
  }

  const subscribedUsers = await prisma.user.findMany({
    where: { isActive: true, subscribeToEvents: true },
    select: { email: true, calendarToken: true },
  })

  console.log(
    `[${LABEL}] Sending reminders to ${subscribedUsers.length} subscribed users for ${due.length} event(s).`
  )

  let sent = 0
  const errors: string[] = []

  for (const event of due) {
    const ok = await sendEventReminderBatch({
      users: subscribedUsers,
      eventTitle: event.title,
      eventDate: formatEventDate(event.startDatetime),
      eventLocation: event.locationText || undefined,
      eventUrl: `${baseUrl}/app/events/${event.id}`,
      baseUrl,
    })

    if (!ok) {
      errors.push(`batch failed for event ${event.id}`)
      console.error(`[${LABEL}] Batch send failed for event ${event.id} (${event.title})`)
      continue
    }

    await prisma.event.update({
      where: { id: event.id },
      data: { reminderSentAt: new Date() },
    })
    console.log(`[${LABEL}] Sent reminder for event ${event.id} (${event.title})`)
    sent += 1
  }

  return {
    message: 'Event reminders run complete',
    dueCount: due.length,
    sent,
    errors: errors.length ? errors : undefined,
  }
}
