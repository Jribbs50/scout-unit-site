'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import toast from 'react-hot-toast'

interface DeleteNewsButtonProps {
  newsId: string
  newsTitle: string
}

export function DeleteNewsButton({ newsId, newsTitle }: DeleteNewsButtonProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (!confirm(`Delete "${newsTitle}"? This cannot be undone.`)) return

    setIsDeleting(true)
    try {
      const res = await fetch(`/api/admin/news/${newsId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to delete post')
      }

      toast.success('Post deleted')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete post')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleDelete}
      disabled={isDeleting}
      className="text-neutral-400 hover:text-red-600"
    >
      <Trash2 className="w-4 h-4" />
    </Button>
  )
}
