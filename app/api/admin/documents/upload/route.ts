/**
 * POST multipart/form-data with field "file" — uploads to Vercel Blob for Manage Documents.
 */

import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import { put } from '@vercel/blob'
import { getSession } from '@/lib/auth'
import { getUserRoles, isLeader } from '@/lib/rbac-v2'
import { DOCUMENT_MAX_BYTES } from '@/lib/document-upload'
import {
  isAllowedResolvedMime,
  resolveDocumentMime,
} from '@/lib/document-upload-server'

function safeBaseName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(0, 120)
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const roles = await getUserRoles(session.user.id)
    if (!isLeader(roles)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const resolvedType = resolveDocumentMime(file.name, file.type)
    if (!isAllowedResolvedMime(resolvedType)) {
      return NextResponse.json(
        {
          error:
            'Unsupported file type. Use PDF, Word, Excel, PowerPoint, plain text, or CSV.',
        },
        { status: 400 }
      )
    }

    if (file.size > DOCUMENT_MAX_BYTES) {
      return NextResponse.json(
        {
          error: `File too large. Maximum size is ${Math.round(DOCUMENT_MAX_BYTES / (1024 * 1024))} MB.`,
        },
        { status: 400 }
      )
    }

    const extension = path.extname(file.name) || '.bin'
    const base = safeBaseName(path.basename(file.name, extension)) || 'document'
    const pathname = `documents/${Date.now()}-${base}${extension}`

    const blob = await put(pathname, file, {
      access: 'public',
      contentType: resolvedType || 'application/octet-stream',
    })

    return NextResponse.json({
      success: true,
      url: blob.url,
      contentType: resolvedType,
      size: file.size,
    })
  } catch (error) {
    console.error('Document upload error:', error)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }
}
