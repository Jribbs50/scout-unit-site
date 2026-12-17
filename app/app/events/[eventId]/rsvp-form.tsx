'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, X } from 'lucide-react'
import toast from 'react-hot-toast'
import type { EventRsvp } from '@prisma/client'

interface RsvpFormProps {
  eventId: string
  currentRsvp?: EventRsvp | null
  userRole: 'scout' | 'parent' | 'leader'
}

export function RsvpForm({ eventId, currentRsvp, userRole }: RsvpFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [canDrive, setCanDrive] = useState(currentRsvp?.canDrive ?? false)
  const isScout = userRole === 'scout'

  async function handleRsvp(status: 'going' | 'not_going') {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/rsvp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status,
            needRide: false,
            canDrive: isScout ? false : canDrive,
          }),
        })

        if (!res.ok) throw new Error('Failed to update RSVP')

        toast.success(status === 'going' ? "You're going!" : 'RSVP updated')
        router.refresh()
      } catch {
        toast.error('Failed to update RSVP')
      }
    })
  }

  function handleCanDriveChange(checked: boolean) {
    setCanDrive(checked)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/rsvp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: currentRsvp!.status,
            needRide: false,
            canDrive: checked,
          }),
        })

        if (!res.ok) throw new Error('Failed to update')
        router.refresh()
      } catch {
        setCanDrive(!checked)
        toast.error('Failed to update transportation preference')
      }
    })
  }

  const isGoing = currentRsvp?.status === 'going'
  const isNotGoing = currentRsvp?.status === 'not_going'

  return (
    <div className="space-y-6">
      {/* Status Display */}
      {currentRsvp && (
        <div className="flex items-center gap-2 p-3 bg-neutral-50 rounded-xl">
          {isGoing ? (
            <>
              <Badge variant="success">
                <CheckCircle className="w-3 h-3 mr-1" />
                Going
              </Badge>
              <span className="text-sm text-neutral-500">You're signed up</span>
            </>
          ) : (
            <>
              <Badge variant="danger">Not Going</Badge>
              <span className="text-sm text-neutral-500">You've declined</span>
            </>
          )}
        </div>
      )}

      {/* RSVP Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant={isGoing ? 'scout' : 'scout-outline'}
          onClick={() => handleRsvp('going')}
          disabled={isPending}
          className="w-full"
        >
          <CheckCircle className="w-4 h-4 mr-2" />
          Going
        </Button>
        <Button
          variant={isNotGoing ? 'danger' : 'danger-outline'}
          onClick={() => handleRsvp('not_going')}
          disabled={isPending}
          className="w-full"
        >
          <X className="w-4 h-4 mr-2" />
          Not Going
        </Button>
      </div>

      {/* Transportation - parents/leaders only, only when going */}
      {!isScout && isGoing && (
        <div className="space-y-4 pt-4 border-t border-neutral-100">
          <p className="text-sm font-medium text-neutral-700">Transportation</p>
          <Toggle
            label="I can drive"
            description="Help transport other scouts"
            checked={canDrive}
            onChange={handleCanDriveChange}
          />
        </div>
      )}
    </div>
  )
}
