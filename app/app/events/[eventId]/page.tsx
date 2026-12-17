import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUserRoles, hasRole } from '@/lib/rbac'
import { requiresEmergencyContacts } from '@/lib/event-approval'
import { canManageEmergencyContacts, getSavedContactsForUser } from '@/lib/emergency-contacts'
import { formatDate, formatDateTime, formatTime, getEventCategoryLabel, hasEventStarted, isEventPast } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  DollarSign,
  FileText,
  Package,
  Users,
} from 'lucide-react'
import { RsvpForm } from './rsvp-form'
import { PermissionForm } from './permission-form'
import { PaymentSection } from './payment-section'
import { getSiteSetupState } from '@/lib/site-settings'
import { ScoutRsvpSection } from './scout-rsvp-section'
import { EmergencyContactsForm } from './emergency-contacts-form'
import { LinkifiedLines, LinkifiedParagraphs } from '@/components/events/linkified-event-text'

import type { EventEmergencyContact } from '@prisma/client'

interface Props {
  params: Promise<{ eventId: string }>
}

/** Read-only RSVP label once the event has started: present tense while it runs, past tense after. */
function getLockedRsvpLabel(status: string, isPast: boolean) {
  if (status === 'going') return isPast ? 'Went' : 'Going'
  return isPast ? 'Did not attend' : 'Not going'
}

/** Flattens the stored snapshot into the shape the client form expects. */
function toConfirmedContacts(record: EventEmergencyContact | null) {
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
    confirmedAt: record.confirmedAt.toISOString(),
  }
}

async function getEvent(eventId: string) {
  try {
    return await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        rsvps: {
          include: {
            user: { select: { id: true, displayName: true, role: true } },
          },
        },
        permissionAcks: true,
        paymentMarks: true,
        emergencyContacts: true,
        createdBy: {
          select: { displayName: true },
        },
      },
    })
  } catch {
    return null
  }
}

async function getLinkedScouts(userId: string) {
  try {
    // Get the user's person record
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { personId: true },
    })

    if (!user?.personId) return []

    // Get all family groups this person belongs to
    const familyMemberships = await prisma.familyMembership.findMany({
      where: {
        personId: user.personId,
        status: 'ACTIVE',
      },
      select: { familyGroupId: true },
    })

    if (familyMemberships.length === 0) return []

    const familyGroupIds = familyMemberships.map((m) => m.familyGroupId)

    // Get all scout members from these families
    const scoutMemberships = await prisma.familyMembership.findMany({
      where: {
        familyGroupId: { in: familyGroupIds },
        type: 'SCOUT',
        status: 'ACTIVE',
        person: {
          user: {
            isActive: true,
          },
        },
      },
      include: {
        person: {
          include: {
            user: {
              select: { id: true, displayName: true },
            },
          },
        },
      },
      orderBy: {
        person: {
          firstName: 'asc',
        },
      },
    })

    // Map to the expected format
    return scoutMemberships
      .filter((m) => m.person.user) // Only scouts with user accounts
      .map((m) => ({
        id: m.person.user!.id,
        displayName: m.person.user!.displayName,
      }))
  } catch (error) {
    console.error('Error fetching linked scouts:', error)
    return []
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params
  const session = await getSession()
  if (!session) return { title: 'Event' }

  const event = await getEvent(eventId)
  if (!event) return { title: 'Event Not Found' }

  return {
    title: event.title,
    description: event.description || `Event details for ${event.title}`,
  }
}

export default async function EventDetailPage({ params }: Props) {
  const { eventId } = await params
  const session = await getSession()
  if (!session) return null

  const event = await getEvent(eventId)
  if (!event) notFound()

  const { settings } = await getSiteSetupState()
  const userId = session.user.id
  const roles = await getUserRoles(userId)
  const isScout = hasRole(roles, 'SCOUT')
  const isParent = hasRole(roles, 'PARENT')
  const isLeader = hasRole(roles, 'LEADER') || hasRole(roles, 'ADMIN_LEADER')
  const isParentOrLeader = isParent || isLeader

  // Keep userRole for backwards compatibility with RSVP form
  const userRole = session.user.role

  // Get the current user's RSVP
  const myRsvp = event.rsvps.find((r) => r.userId === userId) || null

  // Get permission and payment for current user (parent's own, where scoutUserId is null)
  const myPermission = event.permissionAcks.find((a) => a.parentUserId === userId && !a.scoutUserId) || null
  const myPayment = event.paymentMarks.find((p) => p.parentUserId === userId && !p.scoutUserId) || null

  const myIsGoing = myRsvp?.status === 'going' && myRsvp.parentConfirmed
  const hasCost = event.costAmount && event.costAmount > 0
  const isPast = isEventPast(event.startDatetime, event.endDatetime)
  // RSVPs and payment choices lock once the event starts
  const isLocked = hasEventStarted(event.startDatetime)

  // Campouts collect two emergency contacts per attendee. Scouts never see them.
  const needsEmergencyContacts = requiresEmergencyContacts(event) && !isPast
  const canSeeEmergencyContacts = canManageEmergencyContacts(roles)
  const showEmergencyContacts = needsEmergencyContacts && canSeeEmergencyContacts

  const savedContacts = showEmergencyContacts
    ? (await getSavedContactsForUser(userId)).map((contact) => ({
        id: contact.id,
        name: contact.name,
        phone: contact.phone,
        relationship: contact.relationship,
      }))
    : []

  const myEmergencyContacts =
    event.emergencyContacts.find((record) => record.attendeeUserId === userId) || null

  // Fetch linked scouts for parents/leaders
  const scouts = isParentOrLeader ? await getLinkedScouts(userId) : []

  // Get RSVP, permission, and payment data for each scout (per-scout lookup)
  const scoutData = scouts.map((scout) => {
    const rsvp = event.rsvps.find((r) => r.userId === scout.id) || null
    const permission = event.permissionAcks.find((a) => a.parentUserId === userId && a.scoutUserId === scout.id) || null
    const payment = event.paymentMarks.find((p) => p.parentUserId === userId && p.scoutUserId === scout.id) || null
    const isConfirmedGoing = rsvp?.status === 'going' && rsvp.parentConfirmed
    const emergencyContacts =
      event.emergencyContacts.find((record) => record.attendeeUserId === scout.id) || null

    return { scout, rsvp, permission, payment, emergencyContacts, isConfirmedGoing }
  })

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back Link */}
      <Link href="/app/events">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>
      </Link>

      {/* Event Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Badge variant="scout">
              {formatDate(event.startDatetime, { month: 'short', day: 'numeric' })}
            </Badge>
            <Badge variant={event.category as any}>
              {getEventCategoryLabel(event.category)}
            </Badge>
            {event.visibility === 'member_only' && (
              <Badge variant="default">Members Only</Badge>
            )}
            {isPast && (
              <Badge variant="default">Past Event</Badge>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-2">
            {event.title}
          </h1>
          <p className="text-neutral-500">Posted by {event.createdBy.displayName}</p>
        </div>
        {isLeader && (
          <Link href={`/app/admin/events/${event.id}/roster`}>
            <Button variant="scout">
              <Users className="w-4 h-4 mr-2" />
              View Roster
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Details Card */}
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-scout-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-neutral-900">Date</p>
                    <p className="text-neutral-600">
                      {formatDate(event.startDatetime)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-scout-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-neutral-900">Time</p>
                    <p className="text-neutral-600">
                      {formatTime(event.startDatetime)}
                      {event.endDatetime && ` - ${formatTime(event.endDatetime)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-scout-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-neutral-900">Location</p>
                    <p className="text-neutral-600">{event.locationText}</p>
                  </div>
                </div>

                {hasCost && (
                  <div className="flex items-start gap-3">
                    <DollarSign className="w-5 h-5 text-scout-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-neutral-900">Cost</p>
                      <p className="text-neutral-600">${event.costAmount}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Description */}
          {event.description && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-scout-600" />
                  <CardTitle>Description</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose-troop max-w-none [&_a]:break-words [&_a]:font-medium">
                  <LinkifiedParagraphs text={event.description} />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Packing Notes */}
          {event.packingNotes && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-scout-600" />
                  <CardTitle>What to Bring</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose-troop max-w-none [&_a]:break-words [&_a]:font-medium">
                  <LinkifiedLines text={event.packingNotes} />
                </div>
              </CardContent>
            </Card>
          )}

        </div>

        {/* Sidebar - Actions */}
        <div className="space-y-6">

          {/* ========== SCOUT VIEW ========== */}
          {isScout && (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Your RSVP</CardTitle>
                    {event.rsvpRequired && !myRsvp && (
                      <Badge variant="warning">Required</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {myRsvp && !myRsvp.parentConfirmed && (
                    <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                      <p className="text-sm text-amber-800">
                        Waiting for parent confirmation
                      </p>
                    </div>
                  )}
                  {myRsvp && myRsvp.parentConfirmed && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl">
                      <p className="text-sm text-green-800">
                        Parent confirmed your RSVP
                      </p>
                    </div>
                  )}
                  {!isLocked && <RsvpForm eventId={event.id} currentRsvp={myRsvp} userRole={userRole} />}
                  {isLocked && myRsvp && (
                    <Badge variant={myRsvp.status === 'going' ? 'success' : 'danger'}>
                      {getLockedRsvpLabel(myRsvp.status, isPast)}
                    </Badge>
                  )}
                  {isLocked && !myRsvp && (
                    <p className="text-sm text-neutral-500">No RSVP submitted</p>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {/* ========== PARENT / LEADER VIEW ========== */}
          {isParentOrLeader && (
            <>
              {/* Own RSVP */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Your RSVP</CardTitle>
                    {event.rsvpRequired && !myRsvp && (
                      <Badge variant="warning">Required</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {!isLocked ? (
                    <RsvpForm eventId={event.id} currentRsvp={myRsvp} userRole={userRole} />
                  ) : myRsvp ? (
                    <Badge variant={myRsvp.status === 'going' ? 'success' : 'danger'}>
                      {getLockedRsvpLabel(myRsvp.status, isPast)}
                    </Badge>
                  ) : (
                    <p className="text-sm text-neutral-500">No RSVP submitted</p>
                  )}
                </CardContent>
              </Card>

              {/* Own Permission & Payment (if going to paid event) */}
              {myIsGoing && hasCost && (
                <>
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Your Permission</CardTitle>
                        {!myPermission && <Badge variant="warning">Required</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <PermissionForm
                        eventId={event.id}
                        eventTitle={event.title}
                        currentAck={myPermission}
                        locked={isLocked}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Your Payment</CardTitle>
                        {!myPayment && <Badge variant="warning">Required</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <PaymentSection
                        eventId={event.id}
                        costAmount={event.costAmount!}
                        currentPayment={myPayment}
                        locked={isLocked}
                        unitName={settings.displayName}
                      />
                    </CardContent>
                  </Card>
                </>
              )}

              {/* Own Emergency Contacts (campouts) */}
              {myIsGoing && showEmergencyContacts && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Your Emergency Contacts</CardTitle>
                      {!myEmergencyContacts && <Badge variant="warning">Required</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <EmergencyContactsForm
                      eventId={event.id}
                      attendeeUserId={userId}
                      attendeeLabel="you"
                      savedContacts={savedContacts}
                      current={toConfirmedContacts(myEmergencyContacts)}
                      locked={isLocked}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Scout RSVPs */}
              {scouts.length > 0 && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-scout-600" />
                      <CardTitle>Scout RSVPs</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6 divide-y divide-neutral-100">
                      {scoutData.map(({ scout, rsvp }) => (
                        <div key={scout.id} className="pt-4 first:pt-0">
                          <ScoutRsvpSection
                            eventId={event.id}
                            scout={scout}
                            existingRsvp={rsvp}
                            eventStartDatetime={event.startDatetime}
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Per-scout Emergency Contacts (campouts) */}
              {showEmergencyContacts && scoutData.some((s) => s.isConfirmedGoing) && (
                <>
                  {scoutData
                    .filter((s) => s.isConfirmedGoing)
                    .map(({ scout, emergencyContacts }) => (
                      <Card key={scout.id}>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>{scout.displayName} - Emergency Contacts</CardTitle>
                            {!emergencyContacts && <Badge variant="warning">Required</Badge>}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <EmergencyContactsForm
                            eventId={event.id}
                            attendeeUserId={scout.id}
                            attendeeLabel={scout.displayName}
                            savedContacts={savedContacts}
                            current={toConfirmedContacts(emergencyContacts)}
                            locked={isLocked}
                          />
                        </CardContent>
                      </Card>
                    ))}
                </>
              )}

              {/* Per-scout Permission & Payment (for confirmed going scouts on paid events) */}
              {hasCost && scoutData.some((s) => s.isConfirmedGoing) && (
                <>
                  {scoutData
                    .filter((s) => s.isConfirmedGoing)
                    .map(({ scout, permission, payment }) => (
                      <div key={scout.id} className="space-y-6">
                        <Card>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle>{scout.displayName} - Permission</CardTitle>
                              {!permission && <Badge variant="warning">Required</Badge>}
                            </div>
                          </CardHeader>
                          <CardContent>
                            <PermissionForm
                              eventId={event.id}
                              eventTitle={`${event.title} (${scout.displayName})`}
                              currentAck={permission}
                              scoutUserId={scout.id}
                              locked={isLocked}
                            />
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle>{scout.displayName} - Payment</CardTitle>
                              {!payment && <Badge variant="warning">Required</Badge>}
                            </div>
                          </CardHeader>
                          <CardContent>
                            <PaymentSection
                              eventId={event.id}
                              costAmount={event.costAmount!}
                              currentPayment={payment}
                              scoutUserId={scout.id}
                              locked={isLocked}
                              unitName={settings.displayName}
                            />
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
