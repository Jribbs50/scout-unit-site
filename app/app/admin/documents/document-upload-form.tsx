'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'
import {
  DOCUMENT_FILE_ACCEPT,
  DOCUMENT_MAX_BYTES,
  DOCUMENT_MAX_SIZE_LABEL,
  uploadDocumentFile,
} from '@/lib/document-upload'
import {
  deleteLeaderImageBlob,
  isVercelBlobImageUrl,
} from '@/lib/leader-image-upload'

type SourceMode = 'link' | 'upload'

interface DocumentUploadFormProps {
  /** LEADER / ADMIN_LEADER only — Scout Leaders cannot set leader-only documents */
  canSetLeaderOnly?: boolean
}

export function DocumentUploadForm({ canSetLeaderOnly = false }: DocumentUploadFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [sourceMode, setSourceMode] = useState<SourceMode>('link')
  const [fileUrl, setFileUrl] = useState('')
  const [leaderOnly, setLeaderOnly] = useState(false)

  async function discardStagedBlobIfNeeded(url: string) {
    if (url && isVercelBlobImageUrl(url)) {
      await deleteLeaderImageBlob(url)
    }
  }

  async function setMode(next: SourceMode) {
    if (next === sourceMode) return
    if (sourceMode === 'upload' && next === 'link') {
      await discardStagedBlobIfNeeded(fileUrl)
      setFileUrl('')
    }
    if (sourceMode === 'link' && next === 'upload') {
      setFileUrl('')
    }
    setSourceMode(next)
  }

  async function handleFileChosen(file: File | null) {
    if (!file) return
    if (file.size > DOCUMENT_MAX_BYTES) {
      toast.error(`File must be ${DOCUMENT_MAX_SIZE_LABEL} or smaller.`)
      return
    }

    setIsUploading(true)
    try {
      await discardStagedBlobIfNeeded(fileUrl)
      const url = await uploadDocumentFile(file)
      setFileUrl(url)
      toast.success('File uploaded — click Save Document to publish.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleReplaceUpload() {
    await discardStagedBlobIfNeeded(fileUrl)
    setFileUrl('')
    fileInputRef.current?.click()
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const trimmedUrl = fileUrl.trim()
    if (!trimmedUrl) {
      toast.error(sourceMode === 'link' ? 'Enter a document link.' : 'Upload a file first.')
      return
    }

    setIsSubmitting(true)

    const form = e.currentTarget
    const formData = new FormData(form)
    const data = {
      title: formData.get('title') as string,
      category: formData.get('category') as string,
      fileUrl: trimmedUrl,
      version: (formData.get('version') as string) || null,
      leaderOnly: canSetLeaderOnly ? leaderOnly : false,
    }

    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const payload = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(
          typeof payload.error === 'string' ? payload.error : 'Failed to save document'
        )
      }

      toast.success('Document saved!')
      form.reset()
      setFileUrl('')
      setSourceMode('link')
      setLeaderOnly(false)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save document')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Document Title"
          name="title"
          required
          placeholder="e.g., BSA Medical Form Part A"
        />
        <Select
          label="Category"
          name="category"
          options={[
            { value: 'medical_blank', label: 'Medical Forms' },
            { value: 'policy', label: 'Policies' },
            { value: 'gear', label: 'Gear Lists' },
            { value: 'resources', label: 'Resources' },
            { value: 'agendas', label: 'Meeting Agendas' },
            { value: 'misc', label: 'Miscellaneous' },
          ]}
        />
      </div>

      <div>
        <span className="mb-2 block text-sm font-medium text-neutral-700">Document source</span>
        <div className="flex gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1">
          <button
            type="button"
            onClick={() => void setMode('link')}
            className={cn(
              'flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors',
              sourceMode === 'link'
                ? 'border-scout-200 bg-scout-50 text-scout-800'
                : 'border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            )}
          >
            Link
          </button>
          <button
            type="button"
            onClick={() => void setMode('upload')}
            className={cn(
              'flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors',
              sourceMode === 'upload'
                ? 'border-scout-200 bg-scout-50 text-scout-800'
                : 'border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            )}
          >
            Upload file
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 space-y-2">
          {sourceMode === 'link' ? (
            <Input
              label="File URL"
              name="fileUrlDisplay"
              type="url"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://drive.google.com/… or any public link"
              autoComplete="off"
            />
          ) : (
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">File</label>
              <input
                ref={fileInputRef}
                type="file"
                accept={DOCUMENT_FILE_ACCEPT}
                onChange={(e) => {
                  void handleFileChosen(e.target.files?.[0] ?? null)
                  e.currentTarget.value = ''
                }}
                disabled={isUploading}
                className="hidden"
              />
              {fileUrl ? (
                <div className="flex items-center gap-3 rounded-lg border bg-neutral-50 p-2">
                  <span className="min-w-0 flex-1 break-all text-xs text-green-700">{fileUrl}</span>
                  <button
                    type="button"
                    onClick={() => void handleReplaceUpload()}
                    disabled={isUploading}
                    className="shrink-0 text-xs text-neutral-500 underline hover:text-neutral-700 disabled:opacity-50"
                  >
                    Replace
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="rounded-lg bg-scout-50 px-3 py-2 text-sm text-scout-700 hover:bg-scout-100 disabled:opacity-50"
                >
                  {isUploading ? 'Uploading…' : 'Choose file'}
                </button>
              )}
              <p className="mt-1 text-xs text-neutral-500">
                PDF, Word, Excel, PowerPoint, text, or CSV — max {DOCUMENT_MAX_SIZE_LABEL}
              </p>
            </div>
          )}
        </div>
        <Input
          label="Version (optional)"
          name="version"
          placeholder="e.g., 2024"
        />
      </div>

      {sourceMode === 'link' ? (
        <p className="text-sm text-neutral-500">
          Paste a link from Google Drive, Dropbox, or another host with sharing enabled, or switch
          to <strong>Upload file</strong> to store the file on this site.
        </p>
      ) : null}

      {canSetLeaderOnly ? (
        <label className="flex cursor-pointer gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
          <input
            type="checkbox"
            checked={leaderOnly}
            onChange={(e) => setLeaderOnly(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 rounded border-neutral-300 text-scout-600 focus:ring-scout-500"
          />
          <span>
            <span className="font-medium text-neutral-900">Leader only</span>
            <span className="mt-0.5 block text-sm text-neutral-600">
              Restrict this document to registered troop leaders and admin leaders on the Documents
              page. Scout Leaders (youth web roles) and families will not see it. Leave unchecked for
              everyone with site access (default).
            </span>
          </span>
        </label>
      ) : null}

      <Button type="submit" variant="scout" loading={isSubmitting} disabled={isUploading}>
        Save Document
      </Button>
    </form>
  )
}
