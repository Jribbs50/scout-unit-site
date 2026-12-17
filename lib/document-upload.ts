/** Allowed MIME types for troop document uploads (Manage Documents). */
export const DOCUMENT_UPLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
])

/** Max upload size for a single document (bytes). */
export const DOCUMENT_MAX_BYTES = 8 * 1024 * 1024 // 8 MB

export function isDocumentMimeAllowed(mime: string): boolean {
  return DOCUMENT_UPLOAD_MIME_TYPES.has(mime)
}

/** Stable ordering for grouped document categories on public/admin lists */
export const DOCUMENT_CATEGORY_ORDER = [
  'medical_blank',
  'policy',
  'gear',
  'resources',
  'agendas',
  'misc',
] as const

export function sortDocumentCategoryEntries<T>(
  entries: [string, T][]
): [string, T][] {
  const idx = (k: string) => {
    const i = (DOCUMENT_CATEGORY_ORDER as readonly string[]).indexOf(k)
    return i === -1 ? 999 : i
  }
  return [...entries].sort((a, b) => idx(a[0]) - idx(b[0]) || a[0].localeCompare(b[0]))
}

export const DOCUMENT_FILE_ACCEPT =
  '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv'

export const DOCUMENT_MAX_SIZE_LABEL = '8 MB'

/** Client: upload a file; returns public blob URL. */
export async function uploadDocumentFile(file: File): Promise<string> {
  if (file.size > DOCUMENT_MAX_BYTES) {
    throw new Error(`File must be ${DOCUMENT_MAX_SIZE_LABEL} or smaller.`)
  }
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch('/api/admin/documents/upload', {
    method: 'POST',
    body: formData,
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Upload failed')
  }
  return data.url as string
}
