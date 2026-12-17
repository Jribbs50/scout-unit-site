import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { requiresEmergencyContacts } from '@/lib/event-approval'
import type { EventCategory } from '@prisma/client'
import { formatDate, formatTime } from '@/lib/utils'
import { getSiteSetupState } from '@/lib/site-settings'

interface RouteContext {
  params: Promise<{ eventId: string }>
}

const paymentMethodLabels: Record<string, string> = {
  cash: 'Cash',
  check: 'Check',
  scout_account: 'Scout Account',
  venmo: 'Venmo',
}

interface RosterMember {
  displayName: string
  role: string
  parentName: string
  drive: string
  paid: string
  paymentType: string
  emergencyContacts: { name: string; phone: string; relationship: string }[]
}

function generatePdfContent(unitName: string, event: {
  title: string
  startDatetime: Date
  locationText: string
  costAmount?: number | null
  category: EventCategory
}, members: RosterMember[]) {
  const hasCost = !!(event.costAmount && event.costAmount > 0)
  const showEmergencyContacts = requiresEmergencyContacts(event)

  let content = `${unitName.toUpperCase()} EVENT ROSTER
================================================================================

EVENT: ${event.title}
DATE: ${formatDate(event.startDatetime)}
TIME: ${formatTime(event.startDatetime)}
LOCATION: ${event.locationText}
${hasCost ? `COST: $${event.costAmount} per person\n` : ''}ATTENDEES: ${members.length}

================================================================================
ATTENDEE LIST
================================================================================

`

  const header = hasCost
    ? 'NAME                          PARENT                        DRIVE   PAID    PAYMENT TYPE'
    : 'NAME                          PARENT                        DRIVE'
  content += header + '\n'
  content += '-'.repeat(header.length) + '\n'

  for (const member of members) {
    const name = member.displayName.padEnd(30)
    const parent = member.parentName.padEnd(30)
    const drive = member.drive.padEnd(8)
    const paid = member.paid.padEnd(8)
    const paymentType = member.paymentType

    content += hasCost
      ? `${name}${parent}${drive}${paid}${paymentType}\n`
      : `${name}${parent}${drive}\n`
  }

  content += '\n' + '='.repeat(header.length) + '\n'
  content += '\nGenerated: ' + new Date().toLocaleString() + '\n'
  content += 'CONFIDENTIAL - For Troop Leadership Use Only\n'

  return content
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession()
    if (!session?.user || session.user.role !== 'leader') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { eventId } = await context.params

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        rsvps: {
          where: { status: 'going' },
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                role: true,
                parent: {
                  select: { displayName: true },
                },
              },
            },
          },
        },
        paymentMarks: {
          select: { parentUserId: true, scoutUserId: true, paymentMethod: true },
        },
        emergencyContacts: true,
      },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    const hasCost = !!(event.costAmount && event.costAmount > 0)

    const members: RosterMember[] = event.rsvps.map((rsvp) => {
      const isScoutUser = rsvp.user.role === 'scout'

      const paymentRecord = isScoutUser
        ? event.paymentMarks.find((p) => p.scoutUserId === rsvp.userId)
        : event.paymentMarks.find((p) => p.parentUserId === rsvp.userId && !p.scoutUserId)

      const drive = rsvp.canDrive ? 'DRIVE' : '—'
      const paid = hasCost ? (paymentRecord ? 'YES' : 'DUE') : '—'
      const paymentType = hasCost && paymentRecord
        ? (paymentMethodLabels[paymentRecord.paymentMethod] || paymentRecord.paymentMethod)
        : '—'

      const contactRecord = event.emergencyContacts.find(
        (record) => record.attendeeUserId === rsvp.userId
      )

      return {
        displayName: rsvp.user.displayName,
        role: rsvp.user.role,
        parentName: isScoutUser ? (rsvp.user.parent?.displayName || '—') : '—',
        drive,
        paid,
        paymentType,
        emergencyContacts: contactRecord
          ? [
              {
                name: contactRecord.contact1Name,
                phone: contactRecord.contact1Phone,
                relationship: contactRecord.contact1Relationship,
              },
              {
                name: contactRecord.contact2Name,
                phone: contactRecord.contact2Phone,
                relationship: contactRecord.contact2Relationship,
              },
            ]
          : [],
      }
    })

    const { settings } = await getSiteSetupState()
    const content = generatePdfContent(settings.displayName, event, members)

    const filename = `roster-${event.title.toLowerCase().replace(/\s+/g, '-')}-${formatDate(event.startDatetime, { month: 'short', day: 'numeric', year: 'numeric' }).replace(/\s+/g, '-')}.txt`

    return new NextResponse(content, {
      headers: {
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error('Roster PDF error:', error)
    return NextResponse.json({ error: 'Failed to generate roster' }, { status: 500 })
  }
}
