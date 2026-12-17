'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Settings, X, Camera, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  deleteLeaderImageBlob,
  isVercelBlobImageUrl,
  LEADER_IMAGE_ACCEPT,
  LEADER_IMAGE_HELP_TEXT,
  uploadLeaderImage,
} from '@/lib/leader-image-upload'

interface EagleScout {
  id: string
  name: string
  year: number
  photoUrl: string | null
}

interface EagleAdminControlsProps {
  eagles: EagleScout[]
}

export function EagleAdminControls({ eagles: initialEagles }: EagleAdminControlsProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [eagles, setEagles] = useState(initialEagles)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState('')
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isNewUploading, setIsNewUploading] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [newEagle, setNewEagle] = useState({ name: '', year: new Date().getFullYear(), photoUrl: '' })

  const editFileInputRef = useRef<HTMLInputElement>(null)
  const createFileInputRef = useRef<HTMLInputElement>(null)

  async function handleUploadEditPhoto(file: File | null) {
    if (!file) return
    setIsUploading(true)
    try {
      const url = await uploadLeaderImage(file, 'eagle')
      // Delete the previously uploaded (unsaved) blob if there is one
      if (photoUrl && photoUrl !== originalPhotoUrl && isVercelBlobImageUrl(photoUrl)) {
        await deleteLeaderImageBlob(photoUrl)
      }
      setPhotoUrl(url)
      toast.success('Photo uploaded')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  async function handleUploadNewPhoto(file: File | null) {
    if (!file) return
    setIsNewUploading(true)
    try {
      const url = await uploadLeaderImage(file, 'eagle')
      // Delete previously uploaded (unsaved) blob if there is one
      if (newEagle.photoUrl && isVercelBlobImageUrl(newEagle.photoUrl)) {
        await deleteLeaderImageBlob(newEagle.photoUrl)
      }
      setNewEagle((prev) => ({ ...prev, photoUrl: url }))
      toast.success('Photo uploaded')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setIsNewUploading(false)
    }
  }

  function startEdit(eagle: EagleScout) {
    setEditingId(eagle.id)
    setPhotoUrl(eagle.photoUrl || '')
    setOriginalPhotoUrl(eagle.photoUrl || '')
  }

  async function handleCancelEdit() {
    if (photoUrl !== originalPhotoUrl && isVercelBlobImageUrl(photoUrl)) {
      await deleteLeaderImageBlob(photoUrl)
    }
    setEditingId(null)
    setPhotoUrl('')
    setOriginalPhotoUrl('')
  }

  async function handleCancelCreate() {
    if (newEagle.photoUrl && isVercelBlobImageUrl(newEagle.photoUrl)) {
      await deleteLeaderImageBlob(newEagle.photoUrl)
    }
    setIsCreating(false)
    setNewEagle({ name: '', year: new Date().getFullYear(), photoUrl: '' })
  }

  async function handleReplaceEditPhoto() {
    if (photoUrl !== originalPhotoUrl && isVercelBlobImageUrl(photoUrl)) {
      await deleteLeaderImageBlob(photoUrl)
    }
    setPhotoUrl(originalPhotoUrl)
    editFileInputRef.current?.click()
  }

  async function handleReplaceNewPhoto() {
    if (newEagle.photoUrl && isVercelBlobImageUrl(newEagle.photoUrl)) {
      await deleteLeaderImageBlob(newEagle.photoUrl)
    }
    setNewEagle((prev) => ({ ...prev, photoUrl: '' }))
    createFileInputRef.current?.click()
  }

  async function handleSave(id: string) {
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/admin/eagle-scouts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoUrl: photoUrl || null }),
      })
      if (!res.ok) throw new Error('Failed to update')
      setEagles(eagles.map((e) => (e.id === id ? { ...e, photoUrl: photoUrl || null } : e)))
      setEditingId(null)
      setPhotoUrl('')
      setOriginalPhotoUrl('')
      toast.success('Photo updated!')
      router.refresh()
    } catch {
      toast.error('Failed to update photo')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRemovePhoto(id: string) {
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/admin/eagle-scouts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoUrl: null }),
      })
      if (!res.ok) throw new Error('Failed to update')
      setEagles(eagles.map((e) => (e.id === id ? { ...e, photoUrl: null } : e)))
      toast.success('Photo removed!')
      router.refresh()
    } catch {
      toast.error('Failed to remove photo')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCreateEagle() {
    if (!newEagle.name.trim()) {
      toast.error('Name is required')
      return
    }
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/admin/eagle-scouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newEagle.name.trim(),
          year: newEagle.year,
          photoUrl: newEagle.photoUrl || null,
        }),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to create')
      }
      const data = await res.json()
      setEagles([...eagles, data.eagle])
      setNewEagle({ name: '', year: new Date().getFullYear(), photoUrl: '' })
      setIsCreating(false)
      toast.success('Eagle Scout added!')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add Eagle Scout')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) return
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/admin/eagle-scouts/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      setEagles(eagles.filter((e) => e.id !== id))
      toast.success('Eagle Scout deleted')
      router.refresh()
    } catch {
      toast.error('Failed to delete Eagle Scout')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-3 rounded-full bg-scout-600 text-white shadow-lg hover:bg-scout-700 transition-colors"
        title="Manage Eagle Scout photos"
      >
        <Settings className="w-6 h-6" />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <Card className="w-full max-w-3xl max-h-[80vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Manage Eagle Scout Photos</h2>
          <button
            onClick={async () => {
              await handleCancelEdit()
              setIsOpen(false)
            }}
            className="p-1 hover:bg-neutral-100 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <CardContent className="overflow-y-auto max-h-[65vh]">
          <p className="text-sm text-neutral-600 mb-4">
            Click on an Eagle Scout to add or change their photo. Photos will be displayed in a
            circular crop.
          </p>

          {/* Hidden file inputs */}
          <input
            ref={editFileInputRef}
            type="file"
            accept={LEADER_IMAGE_ACCEPT}
            onChange={(e) => { void handleUploadEditPhoto(e.target.files?.[0] ?? null); e.currentTarget.value = '' }}
            disabled={isUploading}
            className="hidden"
          />
          <input
            ref={createFileInputRef}
            type="file"
            accept={LEADER_IMAGE_ACCEPT}
            onChange={(e) => { void handleUploadNewPhoto(e.target.files?.[0] ?? null); e.currentTarget.value = '' }}
            disabled={isNewUploading}
            className="hidden"
          />

          {/* Add New Eagle Scout Section */}
          {isCreating ? (
            <div className="bg-scout-50 border border-scout-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-scout-900 mb-3">Add New Eagle Scout</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    placeholder="Scout's full name"
                    value={newEagle.name}
                    onChange={(e) => setNewEagle({ ...newEagle, name: e.target.value })}
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Year <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    placeholder="Year achieved"
                    value={newEagle.year}
                    onChange={(e) => setNewEagle({ ...newEagle, year: parseInt(e.target.value) || new Date().getFullYear() })}
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Photo (optional)</label>
                  {newEagle.photoUrl ? (
                    <div className="flex items-center gap-3 p-2 bg-white border rounded-lg">
                      <img src={newEagle.photoUrl} alt="preview" className="w-12 h-12 object-cover rounded-full" />
                      <span className="flex-1 text-xs text-green-600 break-all min-w-0">{newEagle.photoUrl}</span>
                      <button
                        type="button"
                        onClick={() => void handleReplaceNewPhoto()}
                        className="text-xs text-neutral-500 hover:text-neutral-700 underline shrink-0"
                      >
                        Replace
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => createFileInputRef.current?.click()}
                      disabled={isNewUploading}
                      className="px-3 py-2 text-sm rounded-lg bg-scout-50 text-scout-700 hover:bg-scout-100 disabled:opacity-50"
                    >
                      {isNewUploading ? 'Uploading…' : 'Choose File'}
                    </button>
                  )}
                  <p className="mt-1 text-xs text-neutral-500">{LEADER_IMAGE_HELP_TEXT}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleCreateEagle} variant="scout" disabled={isSubmitting} className="flex-1">
                    {isSubmitting ? 'Adding...' : 'Add Eagle Scout'}
                  </Button>
                  <Button
                    onClick={() => void handleCancelCreate()}
                    variant="secondary"
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Button onClick={() => setIsCreating(true)} variant="scout" className="mb-6 w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add New Eagle Scout
            </Button>
          )}

          {eagles.length === 0 ? (
            <p className="text-center text-neutral-500 py-8">No Eagle Scouts in the database.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {eagles.map((eagle) => (
                <div key={eagle.id} className="text-center">
                  {editingId === eagle.id ? (
                    <div className="space-y-2">
                      <div className="w-20 h-20 rounded-full bg-neutral-100 flex items-center justify-center mx-auto overflow-hidden">
                        {photoUrl ? (
                          <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-8 h-8 text-neutral-400" />
                        )}
                      </div>
                      {photoUrl ? (
                        <button
                          type="button"
                          onClick={() => void handleReplaceEditPhoto()}
                          disabled={isUploading}
                          className="text-xs text-scout-600 hover:text-scout-700 underline disabled:opacity-50"
                        >
                          {isUploading ? 'Uploading…' : 'Replace photo'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => editFileInputRef.current?.click()}
                          disabled={isUploading}
                          className="text-xs px-2 py-1 rounded bg-scout-50 text-scout-700 hover:bg-scout-100 disabled:opacity-50"
                        >
                          {isUploading ? 'Uploading…' : 'Choose File'}
                        </button>
                      )}
                      <div className="flex gap-1 justify-center">
                        <Button
                          size="sm"
                          variant="scout"
                          onClick={() => handleSave(eagle.id)}
                          disabled={isSubmitting || isUploading}
                          className="text-xs px-2 py-1"
                        >
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleCancelEdit()}
                          className="text-xs px-2 py-1"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => startEdit(eagle)} className="group w-full">
                      <div className="relative">
                        {eagle.photoUrl ? (
                          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto bg-neutral-200 group-hover:ring-2 ring-scout-500 transition-all">
                            <img src={eagle.photoUrl} alt={eagle.name} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <img src="/images/bsa-eagle-logo.png" alt="BSA Eagle Scout" className="w-20 h-20 mx-auto" />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-20 h-20 rounded-full bg-black/50 flex items-center justify-center mx-auto">
                            <Camera className="w-6 h-6 text-white" />
                          </div>
                        </div>
                      </div>
                      <p className="text-sm font-medium mt-2 truncate">{eagle.name}</p>
                      <p className="text-xs text-neutral-500">{eagle.year}</p>
                      <div className="flex flex-col gap-1 mt-1">
                        {eagle.photoUrl && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleRemovePhoto(eagle.id) }}
                            className="text-xs text-red-500 hover:underline"
                          >
                            Remove photo
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(eagle.id, eagle.name) }}
                          className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete Eagle Scout
                        </button>
                      </div>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
