'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, X, Clock, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { hasEventStarted } from '@/lib/utils'
import type { EventRsvp } from '@prisma/client'

interface ScoutRsvpSectionProps {
  eventId: string
  scout: { id: string; displayName: string }
  existingRsvp?: EventRsvp | null
  eventStartDatetime: Date
}

export function ScoutRsvpSection({
  eventId,
  scout,
  existingRsvp,
  eventStartDatetime,
}: ScoutRsvpSectionProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const isPast = hasEventStarted(eventStartDatetime)
  const isGoing = existingRsvp?.status === 'going'
  const isNotGoing = existingRsvp?.status === 'not_going'
  const needsConfirmation = existingRsvp && !existingRsvp.parentConfirmed

  async function handleConfirm(status: 'going' | 'not_going') {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/rsvp/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scoutUserId: scout.id, status }),
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Failed to update RSVP')
        }

        toast.success(status === 'going' ? `${scout.displayName} is going!` : 'RSVP updated')
        router.refresh()
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update RSVP')
      }
    })
  }

  async function handleParentRsvp(status: 'going' | 'not_going') {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/rsvp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status,
            forUserId: scout.id,
            needRide: existingRsvp?.needRide ?? false,
            canDrive: existingRsvp?.canDrive ?? false,
          }),
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Failed to update RSVP')
        }

        toast.success(status === 'going' ? `${scout.displayName} is going!` : 'RSVP updated')
        router.refresh()
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to update RSVP')
      }
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-medium text-neutral-900">{scout.displayName}</p>
        {existingRsvp && (
          <Badge variant={isGoing ? 'success' : isNotGoing ? 'danger' : 'warning'}>
            {isGoing ? 'Going' : isNotGoing ? 'Not Going' : 'Pending'}
          </Badge>
        )}
      </div>

      {/* Scout self-RSVPd but needs parent confirmation */}
      {needsConfirmation && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-800">
              {scout.displayName} requested to {isGoing ? 'attend' : 'decline'}. Please confirm.
            </p>
          </div>
          {!isPast && isGoing && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="scout"
                size="sm"
                onClick={() => handleConfirm('going')}
                disabled={isPending}
              >
                <CheckCircle className="w-3 h-3 mr-1" />
                Confirm Going
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => handleConfirm('not_going')}
                disabled={isPending}
              >
                <X className="w-3 h-3 mr-1" />
                Not Going
              </Button>
            </div>
          )}
          {!isPast && isNotGoing && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleConfirm('not_going')}
                disabled={isPending}
              >
                <X className="w-3 h-3 mr-1" />
                Confirm Not Going
              </Button>
              <Button
                variant="scout-outline"
                size="sm"
                onClick={() => handleConfirm('going')}
                disabled={isPending}
              >
                <CheckCircle className="w-3 h-3 mr-1" />
                Going
              </Button>
            </div>
          )}
        </div>
      )}

      {/* No RSVP yet */}
      {!existingRsvp && !isPast && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="scout"
            size="sm"
            onClick={() => handleParentRsvp('going')}
            disabled={isPending}
          >
            <CheckCircle className="w-3 h-3 mr-1" />
            Going
          </Button>
          <Button
            variant="danger-outline"
            size="sm"
            onClick={() => handleParentRsvp('not_going')}
            disabled={isPending}
          >
            <X className="w-3 h-3 mr-1" />
            Not Going
          </Button>
        </div>
      )}

      {/* Parent already confirmed - allow changing */}
      {existingRsvp && existingRsvp.parentConfirmed && !isPast && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={isGoing ? 'scout' : 'scout-outline'}
            size="sm"
            onClick={() => handleParentRsvp('going')}
            disabled={isPending}
          >
            <CheckCircle className="w-3 h-3 mr-1" />
            Going
          </Button>
          <Button
            variant={isNotGoing ? 'danger' : 'danger-outline'}
            size="sm"
            onClick={() => handleParentRsvp('not_going')}
            disabled={isPending}
          >
            <X className="w-3 h-3 mr-1" />
            Not Going
          </Button>
        </div>
      )}

      {/* Past event - read only */}
      {isPast && !existingRsvp && (
        <p className="text-sm text-neutral-500 flex items-center gap-1.5">
          <Clock className="w-3 h-3" />
          No RSVP submitted
        </p>
      )}
    </div>
  )
}
