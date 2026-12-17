'use client'

import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import toast from 'react-hot-toast'

export function EventNotifyNonRsvpButton({ eventId }: { eventId: string }) {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    try {
      setLoading(true)
      const res = await fetch(`/api/admin/events/${eventId}/notify-non-rsvp`, {
        method: 'POST',
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        toast.error(typeof data.error === 'string' ? data.error : 'Failed to send emails')
        return
      }

      if (data.sent === 0) {
        toast.success(data.message || 'No emails sent.')
      } else {
        toast.success(data.message || `Sent to ${data.sent} recipients`)
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={loading}
      onClick={handleClick}
      className="text-scout-600 hover:text-scout-700 hover:bg-scout-50"
      title="Email subscribed members who have not RSVP’d yet"
    >
      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
    </Button>
  )
}
