'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Settings, Plus, Trash2, X, GripVertical, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  deleteLeaderImageBlob,
  isVercelBlobImageUrl,
  LEADER_IMAGE_ACCEPT,
  LEADER_IMAGE_HELP_TEXT,
  uploadLeaderImage,
} from '@/lib/leader-image-upload'

interface HeroImage {
  id: string
  imageUrl: string
  altText: string | null
  sortOrder: number
  active: boolean
}

interface HeroAdminControlsProps {
  images: HeroImage[]
}

export function HeroAdminControls({ images: initialImages }: HeroAdminControlsProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [images, setImages] = useState(initialImages)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [newImageUrl, setNewImageUrl] = useState('')
  const [newAltText, setNewAltText] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleReplace() {
    if (isVercelBlobImageUrl(newImageUrl)) {
      await deleteLeaderImageBlob(newImageUrl)
    }
    setNewImageUrl('')
    fileInputRef.current?.click()
  }

  async function handleUpload(file: File | null) {
    if (!file) return

    setIsUploading(true)

    try {
      const url = await uploadLeaderImage(file, 'hero')
      setNewImageUrl(url)
      toast.success('Image uploaded')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  async function handleAdd() {
    if (!newImageUrl.trim()) {
      toast.error('Please upload an image first')
      return
    }

    if (!newAltText.trim()) {
      toast.error('Please enter a title for the image')
      return
    }

    setIsSubmitting(true)

    try {
      const res = await fetch('/api/admin/hero-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: newImageUrl, altText: newAltText || null }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to add image')
      }

      setImages([...images, data.image])
      setNewImageUrl('')
      setNewAltText('')
      toast.success('Image added!')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add image')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleToggleActive(id: string, active: boolean) {
    try {
      const res = await fetch(`/api/admin/hero-images/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !active }),
      })

      if (!res.ok) throw new Error('Failed to update')

      setImages(images.map((img) => (img.id === id ? { ...img, active: !active } : img)))
      toast.success(active ? 'Image hidden' : 'Image visible')
      router.refresh()
    } catch {
      toast.error('Failed to update image')
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this hero image?')) return

    try {
      const res = await fetch(`/api/admin/hero-images/${id}`, {
        method: 'DELETE',
      })

      if (!res.ok) throw new Error('Failed to delete')

      setImages(images.filter((img) => img.id !== id))
      toast.success('Image deleted')
      router.refresh()
    } catch {
      toast.error('Failed to delete image')
    }
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-3 rounded-full bg-scout-600 text-white shadow-lg hover:bg-scout-700 transition-colors"
        title="Manage hero images"
      >
        <Settings className="w-6 h-6" />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <Card className="w-full max-w-2xl max-h-[80vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Manage Hero Images</h2>
          <button
            onClick={async () => {
              if (isVercelBlobImageUrl(newImageUrl)) await deleteLeaderImageBlob(newImageUrl)
              setNewImageUrl('')
              setNewAltText('')
              setIsOpen(false)
            }}
            className="p-1 hover:bg-neutral-100 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <CardContent className="overflow-y-auto max-h-[60vh] space-y-4">
          {/* Add new image form */}
          <div className="p-4 bg-neutral-50 rounded-xl space-y-3">
            <h3 className="font-medium text-sm text-neutral-700">Add New Image</h3>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Upload image</label>
              <input
                ref={fileInputRef}
                type="file"
                accept={LEADER_IMAGE_ACCEPT}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  void handleUpload(file)
                  e.currentTarget.value = ''
                }}
                disabled={isUploading}
                className="hidden"
              />
              {newImageUrl ? (
                <div className="flex items-center gap-3 p-2 bg-white border rounded-lg">
                  <img src={newImageUrl} alt="preview" className="w-16 h-12 object-cover rounded" />
                  <span className="flex-1 text-xs text-green-600 break-all min-w-0">{newImageUrl}</span>
                  <button
                    type="button"
                    onClick={() => void handleReplace()}
                    className="text-xs text-neutral-500 hover:text-neutral-700 underline shrink-0"
                  >
                    Replace
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="px-3 py-2 text-sm rounded-lg bg-scout-50 text-scout-700 hover:bg-scout-100 disabled:opacity-50"
                >
                  {isUploading ? 'Uploading…' : 'Choose File'}
                </button>
              )}
              <p className="mt-1 text-xs text-neutral-500">Supported: {LEADER_IMAGE_HELP_TEXT}</p>
            </div>
            <Input
              placeholder="Title / Alt text"
              value={newAltText}
              onChange={(e) => setNewAltText(e.target.value)}
            />
            <Button
              onClick={handleAdd}
              disabled={!newImageUrl || !newAltText || isSubmitting || isUploading}
              variant="scout"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Image
            </Button>
          </div>

          {/* Existing images */}
          <div className="space-y-2">
            {images.length === 0 ? (
              <p className="text-center text-neutral-500 py-4">
                No hero images yet. Add one above.
              </p>
            ) : (
              images.map((image) => (
                <div
                  key={image.id}
                  className="flex items-center gap-3 p-3 bg-white border rounded-lg"
                >
                  <GripVertical className="w-4 h-4 text-neutral-400 cursor-grab" />
                  <img
                    src={image.imageUrl}
                    alt={image.altText || ''}
                    className="w-16 h-12 object-cover rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{image.imageUrl}</p>
                    {image.altText && (
                      <p className="text-xs text-neutral-500 truncate">{image.altText}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleToggleActive(image.id, image.active)}
                    className={`p-2 rounded hover:bg-neutral-100 ${
                      image.active ? 'text-scout-600' : 'text-neutral-400'
                    }`}
                    title={image.active ? 'Hide image' : 'Show image'}
                  >
                    {image.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(image.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded"
                    title="Delete image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
