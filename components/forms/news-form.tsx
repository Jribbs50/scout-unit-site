'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import toast from 'react-hot-toast'
import type { NewsPost } from '@prisma/client'
import {
  deleteLeaderImageBlob,
  isVercelBlobImageUrl,
  LEADER_IMAGE_ACCEPT,
  LEADER_IMAGE_HELP_TEXT,
  uploadLeaderImage,
} from '@/lib/leader-image-upload'

interface NewsFormProps {
  post?: NewsPost | null
  mode: 'create' | 'edit'
}

export function NewsForm({ post, mode }: NewsFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [heroImageUrl, setHeroImageUrl] = useState(post?.heroImageUrl || '')
  const [sendEmail, setSendEmail] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const savedHeroImageUrl = post?.heroImageUrl || ''

  function isUnsavedBlob(url: string): boolean {
    return url !== savedHeroImageUrl && isVercelBlobImageUrl(url)
  }

  async function handleReplace() {
    if (isUnsavedBlob(heroImageUrl)) await deleteLeaderImageBlob(heroImageUrl)
    setHeroImageUrl(savedHeroImageUrl)
    fileInputRef.current?.click()
  }

  async function handleCancel() {
    if (isUnsavedBlob(heroImageUrl)) await deleteLeaderImageBlob(heroImageUrl)
    router.back()
  }

  async function handleHeroUpload(file: File | null) {
    if (!file) return

    setIsUploading(true)

    try {
      const url = await uploadLeaderImage(file, 'news')
      setHeroImageUrl(url)
      toast.success('Image uploaded')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)

    const formData = new FormData(e.currentTarget)
    const data = {
      title: formData.get('title') as string,
      category: formData.get('category') as 'campouts' | 'service' | 'advancement' | 'coh' | 'general' | 'misc',
      excerpt: (formData.get('excerpt') as string) || null,
      body: formData.get('body') as string,
      heroImageUrl: heroImageUrl || null,
      ...(mode === 'create' && { sendEmail }),
    }

    try {
      const url = mode === 'create' ? '/api/admin/news' : `/api/admin/news/${post?.id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to save post')
      }

      toast.success(mode === 'create' ? 'Post published!' : 'Post updated!')
      router.push('/app/admin/news')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save post')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Input
        label="Title"
        name="title"
        required
        defaultValue={post?.title}
        placeholder="Post title"
      />

      <Select
        label="Category"
        name="category"
        defaultValue={post?.category || 'campouts'}
        options={[
          { value: 'campouts', label: 'Campouts' },
          { value: 'service', label: 'Service' },
          { value: 'advancement', label: 'Advancement' },
          { value: 'coh', label: 'Court of Honor' },
          { value: 'general', label: 'General Updates' },
          { value: 'misc', label: 'Miscellaneous' },
        ]}
      />

      <Input
        label="Excerpt (optional)"
        name="excerpt"
        defaultValue={post?.excerpt || ''}
        placeholder="Brief summary for previews"
      />

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1">Hero Image</label>
          <input
            ref={fileInputRef}
            type="file"
            accept={LEADER_IMAGE_ACCEPT}
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null
              void handleHeroUpload(file)
              e.currentTarget.value = ''
            }}
            disabled={isUploading}
            className="hidden"
          />
          {heroImageUrl ? (
            <div className="flex items-center gap-3 p-2 bg-neutral-50 border rounded-lg">
              <img src={heroImageUrl} alt="preview" className="w-16 h-12 object-cover rounded" />
              <span className="flex-1 text-xs text-green-600 break-all min-w-0">{heroImageUrl}</span>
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
      </div>

      <Textarea
        label="Content"
        name="body"
        required
        defaultValue={post?.body || ''}
        placeholder="Write your post content..."
        rows={12}
      />

      {mode === 'create' && (
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(e) => setSendEmail(e.target.checked)}
            className="w-4 h-4 rounded border-neutral-300 text-scout-600 focus:ring-scout-500"
          />
          <span className="text-sm text-neutral-700">
            Send email notification to all members
          </span>
        </label>
      )}

      <div className="flex gap-4 pt-4">
        <Button type="submit" variant="scout" loading={isSubmitting || isUploading}>
          {mode === 'create' ? 'Publish Post' : 'Update Post'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => void handleCancel()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
