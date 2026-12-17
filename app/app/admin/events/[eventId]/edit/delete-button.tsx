'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface DeleteEventButtonProps {
  eventId: string
  eventTitle: string
}

export function DeleteEventButton({ eventId, eventTitle }: DeleteEventButtonProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (!confirm(`Are you sure you want to delete "${eventTitle}"? This cannot be undone.`)) {
      return
    }

    setIsDeleting(true)

    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: 'DELETE',
      })

      if (!res.ok) throw new Error('Failed to delete event')

      toast.success('Event deleted')
      router.push('/app/admin/events')
      router.refresh()
    } catch {
      toast.error('Failed to delete event')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Button
      variant="danger"
      size="sm"
      onClick={handleDelete}
      loading={isDeleting}
    >
      <Trash2 className="w-4 h-4 mr-2" />
      Delete
    </Button>
  )
}
