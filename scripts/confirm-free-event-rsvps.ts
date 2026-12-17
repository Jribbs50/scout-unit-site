/**
 * One-time backfill for the "scouts can RSVP to meetings themselves" change.
 *
 * Before that change every scout RSVP started out unconfirmed, so meetings and
 * other free events are sitting in the database waiting on a parent who now has
 * nothing to approve. Those scouts show as "pending" and are left off rosters.
 *
 * This marks them confirmed. Campouts and any event with a cost are untouched —
 * those still need a parent.
 *
 * Run with:  npx tsx scripts/confirm-free-event-rsvps.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function confirmFreeEventRsvps() {
  console.log('Finding unconfirmed RSVPs on events that no longer need approval...\n')

  const stale = await prisma.eventRsvp.findMany({
    where: {
      parentConfirmed: false,
      event: {
        category: { not: 'campout' },
        OR: [{ costAmount: null }, { costAmount: { lte: 0 } }],
      },
    },
    include: {
      event: { select: { title: true, category: true, startDatetime: true } },
      user: { select: { displayName: true } },
    },
  })

  if (stale.length === 0) {
    console.log('Nothing to do — no unconfirmed RSVPs on free events.')
    return
  }

  console.log(`Found ${stale.length} RSVP(s) to confirm:\n`)
  stale.forEach((rsvp) => {
    console.log(
      `  ${rsvp.user.displayName} — ${rsvp.event.title} (${rsvp.event.category}, ` +
        `${rsvp.event.startDatetime.toISOString().slice(0, 10)}) — ${rsvp.status}`
    )
  })

  const result = await prisma.eventRsvp.updateMany({
    where: { id: { in: stale.map((rsvp) => rsvp.id) } },
    data: { parentConfirmed: true },
  })

  console.log(`\nConfirmed ${result.count} RSVP(s).`)
}

confirmFreeEventRsvps()
  .catch((error) => {
    console.error('Backfill failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
