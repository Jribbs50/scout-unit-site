import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { requireLeader } from '@/lib/rbac-v2'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Download } from 'lucide-react'
import { requiresEmergencyContacts } from '@/lib/event-approval'
import { RosterTable, type EmergencyContactPair, type RosterRow } from './roster-table'
import type { EventEmergencyContact } from '@prisma/client'

/** Flattens a stored snapshot into the pair the roster table renders. */
function toContactPair(record: EventEmergencyContact | undefined): EmergencyContactPair | null {
  if (!record) return null

  return {
    contact1: {
      name: record.contact1Name,
      phone: record.contact1Phone,
      relationship: record.contact1Relationship,
    },
    contact2: {
      name: record.contact2Name,
      phone: record.contact2Phone,
      relationship: record.contact2Relationship,
    },
  }
}

interface Props {
  params: Promise<{ eventId: string }>
}

async function getEventRoster(eventId: string) {
  try {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        rsvps: {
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
          select: {
            parentUserId: true,
            scoutUserId: true,
            paymentMethod: true,
          },
        },
        emergencyContacts: true,
      },
    })

    if (!event) return null

    // Fetch all troop members for "No Response" computation
    const allMembers = await prisma.user.findMany({
      select: {
        id: true,
        displayName: true,
        role: true,
        parent: {
          select: { displayName: true },
        },
      },
      orderBy: { displayName: 'asc' },
    })

    return { event, allMembers }
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params
  const data = await getEventRoster(eventId)
  return {
    title: data ? `Roster: ${data.event.title}` : 'Roster Not Found',
  }
}

export default async function EventRosterPage({ params }: Props) {
  await requireLeader()
  const { eventId } = await params
  const data = await getEventRoster(eventId)

  if (!data) notFound()

  const { event, allMembers } = data
  const hasCost = !!(event.costAmount && event.costAmount > 0)
  const showEmergencyContacts = requiresEmergencyContacts(event)

  // Build a set of userIds who have an RSVP
  const rsvpUserIds = new Set(event.rsvps.map((r) => r.userId))

  // Build roster rows from RSVPs
  const rsvpRows: RosterRow[] = event.rsvps.map((rsvp) => {
    const isScoutUser = rsvp.user.role === 'scout'

    const paymentRecord = isScoutUser
      ? event.paymentMarks.find((p) => p.scoutUserId === rsvp.userId)
      : event.paymentMarks.find((p) => p.parentUserId === rsvp.userId && !p.scoutUserId)

    const rsvpStatus = rsvp.status === 'going' ? 'going' as const : 'not_going' as const

    let paymentStatus: 'paid' | 'due' | 'na' = 'na'
    if (hasCost && rsvpStatus === 'going') {
      paymentStatus = paymentRecord ? 'paid' : 'due'
    }

    return {
      id: rsvp.id,
      userName: rsvp.user.displayName,
      userRole: rsvp.user.role as 'scout' | 'parent' | 'leader',
      parentName: isScoutUser ? (rsvp.user.parent?.displayName || null) : null,
      rsvpStatus,
      parentConfirmed: rsvp.parentConfirmed,
      canDrive: rsvp.canDrive,
      paymentStatus,
      paymentMethod: paymentRecord?.paymentMethod || null,
      emergencyContacts: toContactPair(
        event.emergencyContacts.find((record) => record.attendeeUserId === rsvp.userId)
      ),
    }
  })

  // Build "No Response" rows for members with no RSVP
  const noResponseRows: RosterRow[] = allMembers
    .filter((m) => !rsvpUserIds.has(m.id))
    .map((m) => ({
      id: m.id,
      userName: m.displayName,
      userRole: m.role as 'scout' | 'parent' | 'leader',
      parentName: m.role === 'scout' ? (m.parent?.displayName || null) : null,
      rsvpStatus: 'no_response' as const,
      parentConfirmed: null,
      canDrive: false,
      paymentStatus: 'na' as const,
      paymentMethod: null,
      emergencyContacts: null,
    }))

  const allRows = [...rsvpRows, ...noResponseRows]

  // Summary stats
  const goingCount = rsvpRows.filter((r) => r.rsvpStatus === 'going').length
  const notGoingCount = rsvpRows.filter((r) => r.rsvpStatus === 'not_going').length
  const noResponseCount = noResponseRows.length
  const canDriveCount = rsvpRows.filter((r) => r.canDrive).length

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link href="/app/admin/events">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
            Event Roster
          </h1>
          <p className="text-neutral-600 mt-1">{event.title}</p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-sm text-neutral-500">
              {formatDate(event.startDatetime)} · {event.locationText}
            </p>
            {hasCost && (
              <Badge variant="scout">${event.costAmount} / person</Badge>
            )}
          </div>
        </div>
        <a
          href={`/api/events/${event.id}/roster.pdf`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button variant="scout">
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </a>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-bold text-green-600">{goingCount}</p>
            <p className="text-sm text-neutral-500">Going</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-bold text-red-600">{notGoingCount}</p>
            <p className="text-sm text-neutral-500">Not Going</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-bold text-neutral-400">{noResponseCount}</p>
            <p className="text-sm text-neutral-500">No Response</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-bold text-neutral-900">{canDriveCount}</p>
            <p className="text-sm text-neutral-500">Can Drive</p>
          </CardContent>
        </Card>
      </div>

      {/* Roster Table (client component) */}
      <RosterTable
        rows={allRows}
        hasCost={hasCost}
        showEmergencyContacts={showEmergencyContacts}
      />
    </div>
  )
}
