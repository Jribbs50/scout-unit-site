'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, Shield } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { EventPermissionAck } from '@prisma/client'

interface PermissionFormProps {
  eventId: string
  eventTitle: string
  currentAck?: EventPermissionAck | null
  scoutUserId?: string | null
  /** True once the event has started; permission can no longer be submitted online. */
  locked?: boolean
}

export function PermissionForm({
  eventId,
  eventTitle,
  currentAck,
  scoutUserId,
  locked = false,
}: PermissionFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [acknowledged, setAcknowledged] = useState(false)

  async function handleAcknowledge() {
    if (!acknowledged) {
      toast.error('Please check the box to acknowledge')
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/permission-ack`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ acknowledged: true, scoutUserId: scoutUserId || undefined }),
        })

        if (!res.ok) throw new Error('Failed to acknowledge')

        toast.success('Permission acknowledged')
        router.refresh()
      } catch {
        toast.error('Failed to acknowledge permission')
      }
    })
  }

  if (currentAck) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl">
          <Badge variant="success">
            <CheckCircle className="w-3 h-3 mr-1" />
            Acknowledged
          </Badge>
        </div>
        <div className="text-sm text-neutral-500 space-y-1">
          <p>Acknowledged on {formatDateTime(currentAck.acknowledgedAt)}</p>
        </div>
      </div>
    )
  }

  if (locked) {
    return (
      <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-800">
            This event has started, so permission can no longer be submitted here. Please contact a leader.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-amber-900 mb-1">Permission Required</p>
            <p className="text-sm text-amber-800">
              By checking the box below, I grant permission for my scout to participate in{' '}
              <strong>{eventTitle}</strong>.
            </p>
          </div>
        </div>
      </div>

      <Checkbox
        label="I acknowledge and grant permission"
        description="I understand the activity details and accept responsibility"
        checked={acknowledged}
        onChange={(e) => setAcknowledged(e.target.checked)}
      />

      <Button
        variant="scout"
        onClick={handleAcknowledge}
        disabled={!acknowledged || isPending}
        loading={isPending}
        className="w-full"
      >
        Submit Permission
      </Button>
    </div>
  )
}
