'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface DeleteDocumentButtonProps {
  documentId: string
  documentTitle: string
}

export function DeleteDocumentButton({ documentId, documentTitle }: DeleteDocumentButtonProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (!confirm(`Delete "${documentTitle}"? This cannot be undone.`)) return

    setIsDeleting(true)
    try {
      const res = await fetch(`/api/admin/documents/${documentId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to delete document')
      }

      toast.success('Document deleted')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete document')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isDeleting}
      className="text-neutral-400 hover:text-red-600 transition-colors disabled:opacity-50"
      title="Delete document"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  )
}
