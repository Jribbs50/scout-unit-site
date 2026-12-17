import path from 'path'
import { DOCUMENT_UPLOAD_MIME_TYPES } from '@/lib/document-upload'

/** When the browser sends empty or generic MIME, infer from extension (Windows / older browsers). */
const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx':
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx':
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
}

export function resolveDocumentMime(fileName: string, declaredType: string): string {
  if (declaredType && declaredType !== 'application/octet-stream') {
    return declaredType
  }
  const ext = path.extname(fileName).toLowerCase()
  return EXT_TO_MIME[ext] || declaredType || ''
}

export function isAllowedResolvedMime(mime: string): boolean {
  return Boolean(mime && DOCUMENT_UPLOAD_MIME_TYPES.has(mime))
}
